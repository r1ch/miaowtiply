import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb'
import { Busy } from './busy.mjs'
import { unpack } from './pack.mjs'

// The table has a limit on what it reads and writes each second. Over it, the game tries again later.
const slow = async job => {
  try { return await job() } catch (e) {
    if (['ThrottlingException', 'ProvisionedThroughputExceededException', 'RequestLimitExceeded'].includes(e.name)) throw new Busy()
    throw e
  }
}

// One game = one row: pk 'player#<id>', sk 'game'. One more row a day counts the new games: pk 'day#<date>', sk 'new'
export function dynamo(TableName) {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 2 }))
  const key = id => ({ pk: 'player#' + id, sk: 'game' })
  return {
    async read(id) {
      const { Item } = await slow(() => db.send(new GetCommand({ TableName, Key: key(id), ConsistentRead: true })))
      return Item ? { ...Item, state: unpack(Item.state) } : null
    },
    // state is packed. follows = 0 makes a new row; otherwise the row must still be at that revision
    async write(id, state, follows) {
      try {
        await slow(() => db.send(new PutCommand({
          TableName, Item: { ...key(id), state, revision: follows + 1, saved: new Date().toISOString() },
          ...(follows
            ? { ConditionExpression: 'revision = :r', ExpressionAttributeValues: { ':r': follows } }
            : { ConditionExpression: 'attribute_not_exists(pk)' })
        })))
        return true
      } catch (e) {
        if (e.name !== 'ConditionalCheckFailedException') throw e
        return false
      }
    },
    // Counts one more new game on this day, or returns false if there have been enough
    async countNew(day, most) {
      try {
        await slow(() => db.send(new UpdateCommand({
          TableName, Key: { pk: 'day#' + day, sk: 'new' }, UpdateExpression: 'ADD games :one',
          ConditionExpression: 'attribute_not_exists(games) OR games < :most', ExpressionAttributeValues: { ':one': 1, ':most': most }
        })))
        return true
      } catch (e) {
        if (e.name !== 'ConditionalCheckFailedException') throw e
        return false
      }
    }
  }
}
