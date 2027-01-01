import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import { unpack } from './pack.mjs'

// One game = one row: pk 'player#<id>', sk 'game'
export function dynamo(TableName) {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({}))
  const key = id => ({ pk: 'player#' + id, sk: 'game' })
  return {
    async read(id) {
      const { Item } = await db.send(new GetCommand({ TableName, Key: key(id), ConsistentRead: true }))
      return Item ? { ...Item, state: unpack(Item.state) } : null
    },
    // follows = 0 makes a new row; otherwise the row must still be at that revision
    async write(id, state, follows) {
      try {
        await db.send(new PutCommand({
          TableName, Item: { ...key(id), state, revision: follows + 1, saved: new Date().toISOString() },
          ...(follows
            ? { ConditionExpression: 'revision = :r', ExpressionAttributeValues: { ':r': follows } }
            : { ConditionExpression: 'attribute_not_exists(pk)' })
        }))
        return true
      } catch (e) {
        if (e.name !== 'ConditionalCheckFailedException') throw e
        return false
      }
    }
  }
}
