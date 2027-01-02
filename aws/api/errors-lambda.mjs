import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, PutCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb'
import { intake, daily } from './errors.mjs'

const TableName = process.env.TABLE, db = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 1 }))
const unless = async job => { try { return await job() } catch (e) { if (e.name === 'ConditionalCheckFailedException') return false; throw e } }

// Rows: 'day#<date>' 'count'; 'seen#<date>' '<kind>', one a day for each kind; 'kind#<kind>' 'first'; 'new#<date>' '<kind>'
const store = {
  count: (day, most, expires) => unless(async () => !!await db.send(new UpdateCommand({
    TableName, Key: { pk: 'day#' + day, sk: 'count' }, UpdateExpression: 'ADD reports :one SET expires = :e',
    ConditionExpression: 'attribute_not_exists(reports) OR reports < :most', ExpressionAttributeValues: { ':one': 1, ':most': most, ':e': expires }
  }))),
  add: async (day, kind, report, at, expires) => (await db.send(new UpdateCommand({
    TableName, Key: { pk: 'seen#' + day, sk: kind }, ReturnValues: 'UPDATED_NEW',
    UpdateExpression: 'ADD times :one SET report = :r, lastAt = :at, expires = if_not_exists(expires, :e)',
    ExpressionAttributeValues: { ':one': 1, ':r': report, ':at': at, ':e': expires }
  }))).Attributes.times,
  async firstSeen(day, kind, expires) {
    const fresh = await unless(async () => !!await db.send(new PutCommand({ TableName, Item: { pk: 'kind#' + kind, sk: 'first', expires }, ConditionExpression: 'attribute_not_exists(pk)' })))
    if (fresh) await db.send(new PutCommand({ TableName, Item: { pk: 'new#' + day, sk: kind, expires } }))
  },
  newOn: async day => (await db.send(new QueryCommand({ TableName, KeyConditionExpression: 'pk = :p', ExpressionAttributeValues: { ':p': 'new#' + day }, Select: 'COUNT' }))).Count
}

export const handler = intake(store, { origin: process.env.ORIGIN })
export const tell = daily(store, async (Subject, Message) => {
  const { SNSClient, PublishCommand } = await import('@aws-sdk/client-sns')
  await new SNSClient({}).send(new PublishCommand({ TopicArn: process.env.TOPIC, Subject, Message }))
})
