import { dynamo } from './store.mjs'
import { routes, handler as wrap } from './routes.mjs'

export const handler = wrap(routes(dynamo(process.env.TABLE)))
