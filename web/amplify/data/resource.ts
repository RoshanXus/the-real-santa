import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

// Everything is owner-only: you read and write your own rows, nobody else's.
const schema = a.schema({
  // One row per person: profile plus the small stuff that changes often.
  UserState: a
    .model({
      name: a.string(),
      city: a.string(),
      wants: a.string().array(),
      requests: a.json(), // { [giftId]: { stage, at, seenAt, ... } }
      deals: a.json(), // { [swapId]: { stage, gives } }
    })
    .authorization((allow) => [allow.owner()]),

  // One row per gift you listed. The photo is a ~100 KB JPEG data URL, well under DynamoDB's 400 KB item limit.
  Gift: a
    .model({
      title: a.string().required(),
      category: a.string(),
      valueLo: a.integer(),
      valueHi: a.integer(),
      condition: a.string(),
      giveaway: a.boolean(),
      giftedBy: a.string(),
      photo: a.string(),
      note: a.string(), // optional message from the lister to whoever gets it
      kind: a.string(), // 'physical' (default) or 'digital': gift cards, vouchers, codes. The code itself is never stored.
      expires: a.string(), // digital only: 'YYYY-MM', the last month it can be used
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
