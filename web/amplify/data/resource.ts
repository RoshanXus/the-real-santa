import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { courierBridge } from '../functions/courier-bridge/resource';
import { giftScout } from '../functions/gift-scout/resource';
import { santaHelp } from '../functions/santa-help/resource';

// You write only your own rows. Gifts are readable by every logged-in user (that's the market);
// a request is shared by exactly two people: the one asking and the gift's owner.
const schema = a.schema({
  // One row per person: profile plus the small stuff that changes often.
  UserState: a
    .model({
      name: a.string(),
      city: a.string(),
      wants: a.string().array(),
      requests: a.json(), // { [giftId]: { stage, at, seenAt, ... } }
      deals: a.json(), // { [swapId]: { stage, gives } }
      // Your delivery and pickup address. Only you can read it: the other person in a swap never sees it.
      // The app books the courier with it (in a live version, a backend function would pass it to the courier).
      address: a.string(),
      pin: a.string(), // PIN code: shared on a request, since it prices the parcel
      // Owner rules let a row's owner rewrite `owner` itself; that could plant a row (and an address) on someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // One row per gift you listed. The photo itself is in S3 (see amplify/storage); the row keeps its path.
  Gift: a
    .model({
      title: a.string().required(),
      category: a.string(),
      valueLo: a.integer(),
      valueHi: a.integer(),
      condition: a.string(),
      giveaway: a.boolean(),
      giftedBy: a.string(),
      weightKg: a.float(), // from the photo lookup: picks the parcel size when it's sent
      photo: a.string(), // older rows only: the photo as a JPEG data URL, from before photos moved to S3
      photoPath: a.string(), // S3 path of the photo: gifts/<identity id>/<gift id>.jpg
      note: a.string(), // optional message from the lister to whoever gets it
      kind: a.string(), // 'physical' (default) or 'digital': gift cards, vouchers, codes. The code itself is never stored.
      expires: a.string(), // digital only: 'YYYY-MM', the last month it can be used
      ownerName: a.string(), // shown on the card to other users (profiles themselves stay private)
      ownerCity: a.string(),
      // shortcut: field rules locking taken/takenFor/owner here broke listing and removing gifts (AppSync then refuses
      // create with an id, and delete). The swap server re-checks availability (heldElsewhere), so these stay model-level.
      taken: a.boolean(), // promised in an agreed swap or giveaway: off the market. Set by the swap server only.
      takenFor: a.string(), // the request it's promised to: a second request can't take it too
    })
    .authorization((allow) => [allow.owner(), allow.authenticated().to(['read'])]),

  // One person asking another for a gift. The owner can answer with a swap (one of the asker's gifts in return),
  // give it free, or say no; the asker then accepts or declines a proposed swap.
  // status: sent → seen → proposed | given | declined;  proposed → accepted | rejected;  accepted | given → done | cancelled
  Ask: a
    .model({
      giftId: a.id().required(),
      giftTitle: a.string(),
      giftOwner: a.string().required(), // owner identity of the gift's owner
      ownerName: a.string(),
      asker: a.string().required(), // owner identity of the person asking
      askerName: a.string(),
      askerCity: a.string(),
      note: a.string(), // from the asker
      status: a.string().required(),
      offerId: a.id(), // the asker's gift the owner would take in return
      offerTitle: a.string(),
      parties: a.string().array(), // [asker, giftOwner]: both can read and update it
      giftKind: a.string(), // 'physical' or 'digital', kept here in case the gift leaves the market
      offerKind: a.string(),
      giftValue: a.integer(), // what each gift was listed at when the swap was agreed: sets the deposits
      offerValue: a.integer(),
      // Handover, once agreed (accepted or given). Gifts are sent, not met for. The owner sends the gift to the asker;
      // in a swap the asker also sends the offer to the owner. Addresses are never stored here: each person's stays in
      // their own profile and only the courier gets it. Each side: the sender's proof (a photo of the actual item being packed, courier, tracking) or, for digital, the code; then the
      // receiver's check: 'ok' (matches the listing) or 'problem' with what's wrong. Only these two people can read any of it.
      ownerProof: a.string(), // S3 path of the packing photo
      ownerProofCheck: a.string(), // JSON: what Amazon Rekognition found comparing it with the listing photo
      askerProofCheck: a.string(),
      ownerCourier: a.string(),
      ownerTracking: a.string(),
      ownerCode: a.string(), // digital gifts only
      ownerSentAt: a.string(),
      askerProof: a.string(),
      askerCourier: a.string(),
      askerTracking: a.string(),
      askerCode: a.string(),
      askerSentAt: a.string(),
      askerGot: a.string(), // 'ok' | 'problem': the asker's check of what the owner sent
      askerIssue: a.string(),
      ownerGot: a.string(), // the owner's check of what the asker sent (swaps only)
      ownerIssue: a.string(),
      // A doorstep pickup booked in the app, per sending side, as JSON: courier, parcel size, pickup slot and address,
      // price, who pays, booking and payment times, tracking ID. The courier is a demo: no real pickup is booked.
      ownerShip: a.string(),
      askerShip: a.string(),
      // Where each side's parcel goes, as a PIN code only (the full address stays in the receiver's private profile).
      askerPin: a.string(),
      ownerPin: a.string(),
      // Swap deposits, as JSON { amount, orderId, paidAt, paymentId }: refunded when the swap ends, forfeited by whoever
      // won't hand over or sends the wrong item. Paid through Razorpay (test mode), or demo payments without keys.
      askerDeposit: a.string(),
      ownerDeposit: a.string(),
      // Once it's settled: what was refunded to how each person paid, as JSON { amount, sent, via, at }, and money owed
      // from the other person's deposit with the UPI ID to send it to, as JSON { amount, upi, at }.
      ownerRefund: a.string(),
      askerRefund: a.string(),
      ownerPayout: a.string(),
      askerPayout: a.string(),
      // The courier's booking and every status it has reported, as JSON
      // { pickupId, bookedAt, events: { owner: [{ s, at, reason }], asker: [...] } }. Written only by the courier
      // bridge function, from the courier's signed webhook: the apps just show it.
      courier: a.string(),
      // Revision, raised by every write: the server writes only if nobody else wrote since it read (see store.ts).
      rev: a.integer(),
    })
    // The two people can only read: every change goes through the mutations below, which check it on the server.
    // So nobody can mark their own parcel delivered, a payment paid or a swap finished from the browser.
    .authorization((allow) => [allow.ownersDefinedIn('parties').to(['read'])]),

  // Ask for a gift. Who's asking, and the gift's details, are filled in on the server.
  askFor: a
    .mutation()
    .arguments({ giftId: a.id().required(), note: a.string() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Any change to a request (answer, deposit, address, pickup, code check), as JSON fields. The server checks who you
  // are, what stage the request is at and what you may set, and fills in times, prices and amounts itself.
  updateSwap: a
    .mutation()
    .arguments({ askId: a.id().required(), fields: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Remove a request, only before or instead of a handover.
  removeAsk: a
    .mutation()
    .arguments({ askId: a.id().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Pay for a deposit or a pickup: field is ownerDeposit, askerDeposit, ownerShip or askerShip. Returns JSON with what
  // Razorpay's checkout needs (the amount is worked out here), or { paid: true } for a demo payment.
  payStart: a
    .mutation()
    .arguments({ askId: a.id().required(), field: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Was it paid? The server asks Razorpay; the app's word is never taken. Returns 'paid', 'pending' or 'unpaid'.
  payCheck: a
    .mutation()
    .arguments({ askId: a.id().required(), field: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Demo only: what the courier's driver would report (your parcel not collected, or a parcel refused at your door).
  // Checked on the server, then passed to the stand-in courier, which reports it to the webhook.
  demoReport: a
    .mutation()
    .arguments({ askId: a.id().required(), kind: a.string().required(), reason: a.string() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Book the courier for an agreed swap once both pickups are paid. Runs in the courier bridge, which can read the
  // private addresses; the caller must be one of the two people in the swap.
  bookCourier: a
    .mutation()
    .arguments({ askId: a.id().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(courierBridge)),

  // Photo → listing: Amazon Bedrock names the gift in the photo and looks up its price in India and its weight.
  // Takes the photo as a JPEG data URL; returns JSON { title, category, condition, lo, hi, weightKg, priced, sources }.
  describeGift: a
    .query()
    .arguments({ image: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(giftScout)),

  // "Ask Santa" on the FAQ page: a RAG agent over the FAQ and swap steps. Open to visitors who aren't signed in.
  // Returns JSON { answer, sources: [{ id, q }], mode: 'ai' | 'search' | 'none' }.
  askSanta: a
    .query()
    .arguments({ question: a.string().required() })
    .returns(a.string())
    .authorization((allow) => [allow.guest(), allow.authenticated('identityPool'), allow.authenticated()])
    .handler(a.handler.function(santaHelp)),
}).authorization((allow) => [allow.resource(courierBridge)]); // the bridge reads and writes requests and profiles

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
