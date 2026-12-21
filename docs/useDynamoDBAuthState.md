# `useDynamoDBAuthState` — AWS DynamoDB Auth State

> **Adapter:** `useDynamoDBAuthState`
> **Driver:** `@aws-sdk/client-dynamodb` (optional peer — install: `yarn add @aws-sdk/client-dynamodb`)
> **Prefix:** `baileys_auth`
> **Schema:** partition key `pk` (String), sort key `sk` (String)

Stores the session in a DynamoDB table. The adapter **does not create the table** — you create it once with the exact key schema below.

---

## Quick start

```js
import makeWASocket, { useDynamoDBAuthState } from "@teamolduser/khichdi";

const { state, saveCreds, clearAuth, close } = await useDynamoDBAuthState({
  table: process.env.DYNAMODB_TABLE,
  region: process.env.AWS_REGION,
  session: "bot-1",
  prefix: "baileys_auth",
});

const sock = makeWASocket({ auth: state });
sock.ev.on("creds.update", saveCreds);
```

Positional: `(table)`, `(table, session)`.

## Options

| Option        | Default                        | Meaning                                                              |
| ------------- | ------------------------------ | -------------------------------------------------------------------- |
| `table`       | — **(required)**               | DynamoDB table name                                                  |
| `region`      | `AWS_REGION` env / `us-east-1` | AWS region                                                           |
| `prefix`      | `baileys_auth`                 | Key prefix                                                           |
| `session`     | `default`                      | Session ID / namespace                                               |
| `endpoint`    | —                              | Custom endpoint (DynamoDB Local/gateway)                             |
| `credentials` | SDK default chain              | `{ accessKeyId, secretAccessKey, sessionToken? }`                    |
| `client`      | —                              | Existing `DynamoDBClient` — adapter does not close it                |

### Key layout

```
pk = "<prefix>#<session>#<type>"   (partition key, String)
sk = <id>                          (sort key, String)
```

---

## Account + table setup (where to get values)

### 1. AWS account + region

1. Sign in / sign up at [console.aws.amazon.com](https://console.aws.amazon.com).
2. Pick your region, e.g. `Asia Pacific (Mumbai) ap-south-1`. Region must match `AWS_REGION`.

### 2. Create the DynamoDB table (`DYNAMODB_TABLE`)

1. Open **DynamoDB → Tables → Create table**.
2. Table name: e.g. `wa-auth` → `DYNAMODB_TABLE`.
3. **Partition key**: name `pk`, type **String**.
4. **Sort key**: name `sk`, type **String**.
5. Capacity: **On-demand**.
6. Leave indexes/settings default → **Create table**.

> ⚠️ The key names **must** be exactly `pk` and `sk` (both String). The adapter will not create the table for you.

### 3. IAM access

Use an IAM user/key like in [useS3AuthState.md](./useS3AuthState.md), with permissions for this table:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:GetItem",
        "dynamodb:PutItem",
        "dynamodb:DeleteItem",
        "dynamodb:Query",
        "dynamodb:BatchGetItem",
        "dynamodb:BatchWriteItem"
      ],
      "Resource": "arn:aws:dynamodb:<region>:<account-id>:table/wa-auth"
    }
  ]
}
```

Create an access key: **IAM → Users → your user → Security credentials → Create access key → Application running outside AWS**. Copy **Access key ID** and **Secret access key**.

### 4. `.env`

```env
DYNAMODB_TABLE=wa-auth
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
```

Install optional peer:

```bash
yarn add @aws-sdk/client-dynamodb
```

### DynamoDB Local (testing, no AWS account)

```bash
docker run -d -p 8000:8000 amazon/dynamodb-local
```

```js
await useDynamoDBAuthState({
  table: "wa-auth",
  endpoint: "http://localhost:8000",
  region: "us-east-1",
  credentials: { accessKeyId: "local", secretAccessKey: "local" },
  session: "bot-1",
});
```

Create the table first with `aws dynamodb create-table --endpoint-url http://localhost:8000 ...`.

## Using with your bot

```js
const { state, saveCreds } = await useDynamoDBAuthState({
  table: process.env.DYNAMODB_TABLE,
  region: process.env.AWS_REGION,
  session: process.env.SESSION_ID,
});
```

## Common errors

| Error                                          | Fix                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| `needs a table`                                | `DYNAMODB_TABLE` missing                                            |
| `ResourceNotFoundException`                    | Table doesn't exist or is in a different `region`                   |
| `ValidationException: key schema`              | Table keys must be `pk` (String) + `sk` (String)                    |
| `Cannot find package '@aws-sdk/client-dynamodb'` | `yarn add @aws-sdk/client-dynamodb`                               |
| `AccessDeniedException`                        | IAM policy missing DynamoDB actions on that table                   |
