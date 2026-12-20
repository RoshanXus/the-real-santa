// The FAQ's questions and answers, shared by the FAQ page and the "Ask Santa" agent (amplify/functions/santa-help),
// which answers questions from these and the swap steps below. Plain JS so the server can read it too.
export const EMAIL = 'boraroshanraj@gmail.com';

export const QA = [
  ['gifts', 'what', 'What is The Real Santa?', 'A place to swap gifts you won’t use for ones you will. We match people by who will use a gift, not by its price.'],
  ['gifts', 'list', 'Can I swap something I have?', 'Yes, if a courier can carry it: a tumbler, a mug, a book, clothes, a toy, a gadget. Tap “List a gift” and add a photo, then ask for a gift you want. Its owner can pick yours in return.'],
  ['gifts', 'ask', 'How do I ask for a gift?', 'Tap “I want this”. The owner can offer a swap, give it free, or say no. Their answer shows in your Account.'],
  ['gifts', 'twice', 'Can I ask for the same gift twice?', 'No, just one request per gift. Tap “Asked” on the gift to cancel it.'],
  ['gifts', 'photo', 'Why did the form fill itself in?', 'When you add a photo, AI on AWS reads it and fills in the name and category. It can make mistakes: check each field and change anything.'],
  ['gifts', 'free', 'Can I give a gift away for free?', 'Yes. Mark it as free when you list it. The person who gets it pays the courier.'],
  ['gifts', 'banned', 'What can’t I send?', 'Couriers won’t carry perfume, sprays, lighters, fireworks, gas or alcohol. Gadgets with batteries go by road. Liquids go only if sealed.'],
  ['gifts', 'digital', 'Can I swap gift cards or codes?', 'Not for now. A code can’t be checked before it’s used, so we can’t keep that swap safe.'],
  ['money', 'deposit', 'What is a deposit?', 'A promise in money. In a swap, each of you pays one before the gifts travel. It’s worth the gift you get, and never more than ₹10,000.'],
  ['money', 'fee', 'Is the deposit a fee?', 'No. If the swap goes well, it all comes back to you.'],
  ['money', 'freedeposit', 'Do free gifts need a deposit?', 'No. Only swaps have deposits. For a free gift you only pay the courier.'],
  ['money', 'shipping', 'Who pays the courier?', 'In a swap, each of you pays to send your own gift. For a free gift, the person getting it pays. You see the price (₹59 to ₹399) before you pay.'],
  ['money', 'how', 'How do I pay?', 'By UPI, card or netbanking, through Razorpay. In this demo the checkout is pretend: no real money moves.'],
  ['money', 'card', 'Do you see my card number?', 'No. You type it into the payment company’s own window. We never see it or keep it.'],
  ['money', 'extra', 'Can there be an extra charge?', 'If your parcel weighs more than the size you picked, the extra comes out of your refund.'],
  ['refunds', 'when', 'When do I get my deposit back?', 'When the swap ends: you both tap “It matches”, or 48 hours pass with no problem. If a parcel had to go back, it waits until it’s home. Banks then take 5–7 working days.'],
  ['refunds', 'where', 'Where does my money go back to?', 'To the same card or UPI you paid with. Money from the other person’s deposit goes to your UPI ID.'],
  ['refunds', 'cancel', 'What if we cancel before pickup?', 'Everything comes back: your deposit and your courier money.'],
  ['refunds', 'wrong', 'What if I get the wrong thing, or it’s broken?', 'Tap “Report a problem” within 48 hours. Both parcels go back. Their deposit pays for the trips, and you get the rest.'],
  ['refunds', 'kept', 'What if they keep my gift and send nothing?', 'Their deposit is paid to you. It’s worth your gift’s listed price, up to ₹10,000.'],
  ['refunds', 'missed', 'What if the courier can’t pick up a parcel?', 'The swap is off and any collected parcel comes home. If your pickup was missed, that return trip comes out of your courier money, and your deposit if that’s not enough.'],
  ['refunds', 'lost', 'What if the courier loses or breaks a parcel?', `Write to ${EMAIL} before you tap anything. Couriers are responsible for parcels they lose or break, and both deposits wait until it’s sorted.`],
  ['refunds', 'both', 'What if we both say there’s a problem?', 'The deposits wait, and nobody is paid, until we’ve looked into it.'],
  ['safety', 'address', 'Who sees my address?', 'Only the courier. The other person sees just your PIN code.'],
  ['safety', 'cheat', 'How do you stop cheaters?', 'Deposits, one courier collecting both gifts the same day, a packing photo of each gift, and our server checking every step.'],
  ['safety', 'fake', 'Can someone pretend they paid?', 'No. Our server asks the payment company itself whether the money arrived. A screenshot doesn’t count.'],
  ['safety', 'check', 'Why 48 hours?', 'Time to open the parcel and check it. Report nothing and it counts as OK. (2 minutes in this demo.)'],
  ['account', 'signup', 'How do I sign up?', 'With email or Google. Then add your name and city, so nearby gifts show first.'],
  ['account', 'remove', 'How do I remove a request?', 'Tap its × in your Account while it’s waiting for an answer.'],
].map(([topic, id, q, a]) => ({ topic, id, q, a }));

// How a swap works, step by step (the How it works page in words): more for the agent to answer from.
export const STEPS = [
  { id: 'step-yes', q: 'How does a swap work, step 1: you both say yes', a: 'You ask for a gift. The owner picks one of your gifts to take in return, or gives theirs free, or says no. If you both say yes, it is a swap. Free gifts need no swap and no deposit.' },
  { id: 'step-deposit', q: 'Step 2: each of you pays a deposit', a: 'Before anything ships, each of you pays a deposit worth the gift you get (at most ₹10,000), plus the courier for your own parcel. It is not a price and not a fee: it comes back when the swap ends. We hold it through Razorpay, never the other person.' },
  { id: 'step-courier', q: 'Step 3: one courier picks up both gifts', a: 'Nothing is picked up until both deposits and both pickups are paid. Then one courier collects both parcels on the same day. Your address goes only to the courier; the other person sees your PIN code. Until pickup, either of you can cancel for a full refund.' },
  { id: 'step-check', q: 'Step 4: open it and check', a: 'Each sender adds a photo of the gift being packed. When yours arrives you have 48 hours (2 minutes in the demo) to tap It matches or Report a problem. Saying nothing counts as OK.' },
  { id: 'step-back', q: 'Step 5: your deposit comes back', a: 'When the swap ends, your deposit goes back to the card or UPI you paid with; banks take 5 to 7 working days. If someone sends the wrong thing or keeps your gift, their deposit pays you, up to ₹10,000.' },
];
