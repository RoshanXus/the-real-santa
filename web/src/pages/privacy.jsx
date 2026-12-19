import { StrictMode, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Eye, EyeOff, Lock, Trash2 } from 'lucide-react';
import Shell, { EMAIL, MailCard, usePop } from './Shell';
import '../styles.css';
import './pages.css';

// The privacy policy, in plain words. It has to match what the app really does: data/resource.ts (what is stored and
// who may read it), storage/resource.ts (photos), auth/resource.ts (email and Google login), pay.ts (payments).
// Google checks this page before the Google login can be used by everyone, so keep its URL (/privacy.html) stable.

const UPDATED = '19 December 2026';

const SUMMARY = [
  [Eye, 'Others see', 'Your first name, city, the gifts you list and their photos.'],
  [EyeOff, 'Only you see', 'Your email and your full address.'],
  [Lock, 'Never', 'We don’t sell your data, show ads or use trackers.'],
  [Trash2, 'Delete any time', `Email ${EMAIL} and we delete your account and data.`],
];

const SECTIONS = [
  ['Who we are', [
    'The Real Santa is a website for swapping gifts you won’t use for ones you will. It was built for the Winter Hacks hackathon and is run by its maker, who you can reach at ' + EMAIL + '.',
  ]],
  ['What we collect', [
    'Your account: your email address, and your password if you sign up with email. Passwords are kept by Amazon Cognito; we never see them.',
    'If you use “Continue with Google”: only your name and email address from Google. We never see your Google password and we don’t get your contacts, files or anything else.',
    'Your profile: your name, your city, and the gifts you want.',
    'Your gifts: what you list (title, category, value range, condition, a note) and its photo.',
    'Your swaps: who asked for what, the answers, notes you write to each other, delivery progress, and a photo of each gift being packed.',
    'Your address and PIN code, so a courier can pick up and deliver. And your UPI ID, if money from a deposit is owed to you.',
    'Payments: the amount and the payment company’s reference for each deposit and shipping payment. Card, UPI and bank details go to the payment company (Razorpay), never to us. In this demo the checkout is pretend and no real money moves.',
  ]],
  ['Who can see it', [
    'Anyone signed in can see the gifts on offer: their photo, title, details, note, and the lister’s first name and city.',
    'The two people in a swap see each other’s name, city, PIN code, notes, packing photos and delivery progress.',
    'Your email and full address are private. Only the courier booking uses your address; the other person never sees it.',
    'We don’t sell or rent your data to anyone, and we don’t share it except as needed to run a swap (the courier, the payment company) or if the law requires it.',
  ]],
  ['How we use Google data', [
    'Google sign-in gives us your name and email address. We use them only to create your account, to sign you in, and to show your first name to people you swap with. We don’t use Google data for ads, and we don’t give it to anyone else.',
  ]],
  ['Where it’s kept', [
    'Everything is stored on Amazon Web Services (AWS) in Mumbai, India: accounts in Amazon Cognito, swaps and profiles in Amazon DynamoDB, photos in Amazon S3. Data is sent over HTTPS.',
    'Your browser keeps your login session so you stay signed in. We use no advertising or tracking cookies. The site loads its fonts from Google Fonts.',
  ]],
  ['How long we keep it', [
    'We keep your account and gifts until you delete them or ask us to. Records of swaps that involved money are kept while a payment, refund or dispute is still open.',
  ]],
  ['Your choices', [
    'You can edit your profile, remove a gift, or cancel a request in the app at any time.',
    `To see a copy of your data, correct it, or delete your account and everything in it, email ${EMAIL}. We’ll reply as soon as we can.`,
  ]],
  ['Young people', [
    'Swaps can involve money and parcels, so anyone under 18 should use The Real Santa with a parent or guardian.',
  ]],
  ['Changes', [
    'If we change this policy, we’ll update this page and the date at the top.',
  ]],
];

function Privacy() {
  const root = useRef(null);
  usePop(root);
  return (
    <Shell page="privacy">
      <div ref={root} className="wrap policy">
        <header className="policy-head">
          <h1 className="faq-title" aria-label="Your privacy.">
            <span className="ln"><span>Your <em>privacy</em>.</span></span>
          </h1>
          <p className="how-lead">What we collect, who can see it, and how to delete it. Last updated {UPDATED}.</p>
        </header>
        <ul className="policy-summary">
          {SUMMARY.map(([I, t, d]) => (
            <li key={t} className="promise panel" data-pop>
              <span className="promise-icon"><I size={24} aria-hidden="true" /></span>
              <h3>{t}</h3>
              <p>{d}</p>
            </li>
          ))}
        </ul>
        <div className="policy-body">
          {SECTIONS.map(([h, ps]) => (
            <section key={h} data-pop>
              <h2>{h}</h2>
              {ps.map((p) => <p key={p}>{p}</p>)}
            </section>
          ))}
        </div>
        <MailCard title="Questions about your data?" text="Ask us anything, or ask us to delete your account." />
      </div>
    </Shell>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><Privacy /></StrictMode>);
