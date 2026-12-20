# Demo video script: The Real Santa (target 2:50, hard limit 3:00)

Spoken pace is about 2 words a second. Read the **VO** lines out loud; the **Screen** lines say what to show. Cut wherever it says CUT: nobody needs to watch the courier wait.

## Set up before you hit record (10 minutes)

1. **Two browser windows side by side:** a normal window signed in as your Google account, an incognito window signed in as your IITH email account. Both on https://main.d36xtlg4z8wfey.amplifyapp.com, profiles filled in (name, city, address).
2. **One gift each, already listed with a real photo** (for example a pressure cooker on one account and a kettle on the other). Do this before recording; it saves 40 seconds.
3. **AWS console tabs open, region Mumbai (ap-south-1):**
   - Amplify: app `the-real-santa`, branch `main`, the list of builds.
   - Lambda: the function with `courierbridge` in its name, Monitor tab.
   - DynamoDB: Explore items on the `Ask-...` table.
   - CloudWatch: Alarms.
4. **Gmail** open on your inbox, Spam folder (swap emails land there).
5. Screen recorder at 1080p, browser zoom 100%, notifications off.

---

## 0:00 to 0:15 · Hook

**Screen:** Home page, hero "Be the real Santa."

**VO:** "Every Diwali and every Christmas, I end up with a gift I'll never use. Swapping it sounds easy. But that means sending a parcel to a stranger and hoping they send one back."

## 0:15 to 0:30 · The idea

**Screen:** Scroll slowly over Browse.

**VO:** "So I built The Real Santa. You swap the gifts you won't use for ones you will, and you never have to trust the stranger. It runs entirely on AWS, in Mumbai."

## 0:30 to 0:50 · List with AI

**Screen:** List a gift, add a photo, show the Rekognition suggestion chips and the "can be wrong" note.

**VO:** "I add a photo. Amazon Rekognition reads it and suggests names, a category and the condition. It's labelled as AI, so I tap the one that's right."

(You can list it or just show the suggestions; your real gift is already listed.)

## 0:50 to 1:10 · Ask and offer

**Screen:** Incognito account: Browse, tap "I want this" on the other account's gift, send. Normal window: the request appears instantly. Open "See their gifts", tap **Swap for this**. Incognito: **Accept swap**.

**VO:** "My second account asks for my cooker. It shows up on my screen instantly, through AppSync. I pick one of their gifts in return. They accept."

## 1:10 to 1:30 · Deposits and pickup

**Screen:** Each side pays the deposit in the demo checkout (show the "No real money moves" line), taps **Use it** on the address, uploads a packing photo, books and pays the pickup.

**VO:** "Here's the trick. Each of us pays a deposit worth the gift we'll receive, held like escrow, never by the other person. Send the wrong thing and your deposit pays them back. One courier collects both parcels, and the other person only ever sees my PIN code."

## 1:30 to 1:50 · Courier and the AI check

**Screen:** The courier timeline moving. CUT ahead to "At your door". Point at **"Amazon Rekognition: the packing photo looks like the listing"**.

**VO:** "The courier reports every step to a signed webhook on API Gateway. Before the parcel even arrives, Rekognition compares the packing photo with the listing."

## 1:50 to 2:05 · Done

**Screen:** Both sides tap **It matches**. Show "Swap complete" and "Your deposit, refunded".

**VO:** "Both of us check the box and tap 'It matches'. The swap completes, and the deposits come back."

## 2:05 to 2:40 · Under the hood (AWS on screen, required)

**Screen, about 7 seconds each:**
1. Amplify builds list: "Over 30 builds, each one gated by 76 tests."
2. DynamoDB `Ask` table, open the swap item: "Every swap lives here. Only the swap server can write it."
3. Lambda courierbridge, Monitor tab: "One Lambda decides every step, so two taps can never both win."
4. Gmail: the swap email: "Amazon SES emails each person when their swap changes."
5. CloudWatch alarms: "And if anything fails, CloudWatch emails me within five minutes."

**VO:** read the quoted lines above as you switch tabs.

## 2:40 to 2:50 · Last line

**Screen:** Back to the home page.

**VO:** "The other person can be a total stranger. Their deposit is what keeps them honest. This is The Real Santa."

---

## If you're short on time

- Skip the listing (0:30 to 0:50): just show the chips on an already-listed photo for 5 seconds.
- Do the deposits and pickup for one side on camera, and CUT the other side.
- Keep the AWS section. The rules say AWS use only counts if it is shown in the video.

## Upload

YouTube, **Unlisted** (or Public). Title: "The Real Santa: swap gifts safely with strangers, on AWS | Winter Hacks". Put the live link and the repo link in the description.
