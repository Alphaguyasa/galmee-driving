# ROADMAP: Galmee Driving School

## M-exam: exam day

- [x] Exam list: students grouped by exam day, kind and place, each checked against what the transport office asks for (papers, fee paid, 18 on the exam day, items ticked by hand); an item can be let go with a reason
- [x] The same check on the student card for the next exam; date of birth at registration and on the card (Ethiopian calendar)
- [x] Print pack on A4: the student list for the office queue and a cover sheet per student
- [x] Setup: change, reorder, turn off or add what the office asks for
- [ ] Reminder SMS with only the missing items goes out (queued from the exam list; waits for the SMS sender)

## M-polish: everyday details

- [x] Start, first installment, lesson and exam days are picked in the Ethiopian calendar (day, month, year) instead of a Gregorian date box; a day before the first allowed day is flagged
- [x] Share a student's balance from the phone's share menu (Telegram, WhatsApp, SMS, or copy): what is still owed and the last payments

## M0: Foundation (shared pattern for all Galmee products)

- [x] Next.js App Router + TS + Tailwind + shadcn/ui scaffold; `npm run build` passes
- [x] PWA manifest, icons, offline shell; installs from Android Chrome
- [x] Supabase client (`@supabase/ssr`) with `.env.example` values; middleware session refresh
- [x] Auth: sign up, log in, log out; after first signup call `create_tenant` (vertical `driving`)
- [x] next-intl with `am`, `om`, `en`; language switcher; Ethiopic-friendly font (Noto Sans Ethiopic)
- [x] Ethiopian calendar date display helper + tests
- [x] App shell: bottom navigation on mobile, sidebar on desktop, tenant name and logo
- [x] Staff management (owner only): invite staff and managers by link, code or QR (Settings → People who work here), set role, switch someone off
- [x] Generated Supabase TypeScript types committed

## M1: Core screens

- [x] Customers: list, search by name/phone, detail with balance
- [x] Items and stock: not used by this product (a driving school sells courses, not stock)
- [x] Payments and credit: record payment, credit statement
- [x] Reports: today / this week / this Ethiopian month; export CSV
- [x] Offline queue for the main money action with sync status indicator
- [x] Board, today's schedule, exams and today's students' cards open after a cold start with no network; logout removes them from the phone

## M2: Galmee Driving School features

- [x] Student registration with document checklist
- [x] Upload scanned student documents (Supabase Storage): one bucket and a list per student, nothing more (built in M-next)
- [x] Course packages
- [x] Lesson schedule per instructor and vehicle
- [x] Attendance
- [x] Installment payments
- [x] Exam date tracking
- [x] Migration: dr_courses
- [x] Migration: dr_enrollments
- [x] Migration: dr_instructors
- [x] Migration: dr_lessons
- [x] Migration: dr_installments
- [x] Migration: dr_exams
- [x] Remaining balance per student
- [x] Lessons use core `bookings` so an instructor or vehicle cannot be double-booked

## M-next: Tier 1 close-out

- [x] Installment receipt layout + print/reprint
- [x] Storage bucket + upload on student card (`dr_documents`)
- [x] Fix the `dr_documents` delete policy while touching it

## M-after: Tier 2 and 3

- [x] SMS templates: lesson reminder, installment due, exam date, into the notifications queue: switched on per kind in Setup, one message per student an evening, never twice for the same thing, listed on the student card
- [x] Collections + outstanding report by Ethiopian month, CSV
- [x] Offline queue for `dr_pay`
- [ ] Owner Telegram: today's collections + students with lessons done but balance unpaid
- [x] Lesson-count report per instructor (lessons taught, hours, students, missed, cancelled)
- [x] Instructor accounts (instructors log in and see their own day): login picker per instructor in Setup, "Only my lessons" on the schedule
- [x] Vehicle report: lessons, hours and days used per car, and the days it stood still while the school was teaching
- [x] Reports read every row of the period, also past 1,000 (lessons and payments of a busy school were cut off before)
- [x] Board: students who finished their lessons and still owe
- [x] Exam list, exam checks and dates of birth in the full Excel export
- [x] Pass-rate report per instructor (each exam counts for the instructor who taught most of that student's lessons)

Out of scope: vehicle maintenance tracking (that belongs to a garage system). Demo data is complete; it is not extended further.

## M3: Notifications

- [ ] SMS lesson reminder (queued; leaves once the SMS sender has its key)
- [ ] SMS installment due (queued, same)
- [ ] Exam date reminder (queued, same)
- [ ] Edge Function reads `notifications` queue and sends (needs AfroMessage/Telegram keys: ask in the decision log)

## M4: Demo ready

- [x] Demo tenant "Galmee Driving School Demo" with data: 3 course packages, 5 instructors, 4 vehicles, 60 students
- [ ] Demo login documented in the decision log for Alpha (password set by Alpha, never committed)
- [x] The main action works in airplane mode: the screen opens cold from its kept copy, a course payment waits on the phone and is recorded once when the internet is back (checked in a real browser at phone size with the network cut)
- [ ] Amharic and Afaan Oromo text reviewed list in the decision log for Alpha (native speaker)

## M5: Client ready

- [x] Receipt printing (58/80 mm thermal), and the receipt as an SMS or in Telegram from the phone
- [x] Data import from Excel/CSV (student list: name, phone, course, start, national ID, paid so far, installments left)
- [x] Export all tenant data to Excel
- [x] Error monitoring hook (Sentry, DSN via env)
- [x] README: setup, env vars, deploy steps

## Q: Quality and security baseline (do these inside M0 and M1, not after)

- [x] `docs/DESIGN.md` written per the frontend guidelines (palette, type with Ethiopic support, layout wireframes, reviewed against generic defaults)
- [x] Tailwind theme tokens and `next/font` fonts from DESIGN.md
- [x] `server-only` Data Access Layer in `src/server/dal/`; every Server Action validates with zod and re-checks auth + role
- [x] Security headers and CSP with nonce (the security guidelines section 5)
- [x] Cross-tenant RLS test extended to this product's tables and passing
- [x] Playwright screenshot script for 360 px and 1280 px
- [x] `npm audit` clean, Dependabot active
- [x] Self-audit (the security guidelines section 9) recorded in the dev log
- [x] Public "Your data and Galmee" page (`/trust`, am/om/en): whose data it is, who sees it (student documents removable by owner or manager only), payments that cannot be edited, course payments without network, leaving with your data, how to report a problem; each sentence is shown only when the feature behind it has shipped here (claims checklist checked by tests). `/.well-known/security.txt`; link on the login and sign-up pages
- [x] Screen theme: Light, Dark or follow the phone (at the end of home on a phone, in the side bar on wide screens); kept per browser and painted by the server, so there is no flash; dark colours pass WCAG AA (contrast test, and axe in both themes in the screenshots script)
- [x] The phone's address bar follows the chosen screen theme (the header colour in light and in dark, both with media queries when following the phone)

## M-office: papers and money at the desk

- [x] Cash of the day for closing the drawer, by method and by person, with signature lines on paper; staff see only their own
- [x] Training letter to sign and stamp: lessons attended, hours, exams passed, and that it is not a licence
- [x] Subscription page for owner and manager, and a note under the header when a payment is due. Payment steps show once `GALMEE_PAY_TO` is set

## M-desk: fixing mistakes and big schools

- [x] A second lesson or exam from the same open student card is booked (it was taken for a repeat of the first)
- [x] Correct a student's name or phone (owner and manager), with a phone another student has refused
- [x] Student list: the first 100 with "Show all", and a phone found whether it was typed with 0 or +251
- [x] Read-only when the subscription is not paid: payments wait on the phone instead of being lost, and the form says why
- [x] Forms keep what was typed when something is refused or the connection drops; a missing record keeps the navigation
- [x] Take back a wrong payment, with the reason
- [x] Move or cancel an exam date
- [x] A student who stops the course, and who comes back
- [x] Extra lessons sold after the course is used up

## M-yard: planning and the car park

- [x] Book a series of lessons in one go (every day but Sunday, every second day, weekly); a day that is taken is left out and named
- [x] Attended, missed or cancelled marked without a connection; the mark waits on the phone and is sent once
- [x] The day's lessons on paper with room for the student's signature
- [x] Free times of an instructor and a car to tap while booking
- [x] Skills ticked without a connection, also for a lesson whose "attended" still waits on the phone
- [x] The week of all instructors in one table (lessons per day, today marked, tap for the day), also on paper
- [x] Lessons of earlier days that nobody marked: counted on the schedule, with a list to put them right
- [x] A lesson marked attended or missed by mistake can be put right by the owner or a manager
- [x] Students with lessons left and none booked: a list of its own, whoever has waited longest first, with the last lesson and the phone number

## M-offline: a phone that opens anywhere, and a phone that is shared

- [x] Every screen a person opened by tapping also opens without a network, with its scripts, and so do the cards of the students on the schedule, even if nobody opened them; until now only a screen loaded whole was kept, so a tapped one could answer "no internet" during a power cut
- [x] Log out removes the kept screens from the phone, also those of anyone who was logged in there before, and waits until everything recorded without a network is sent, so it never goes out under the next person's name
- [x] A broken connection never throws away what was typed in a form: the text stays, and the screen says whether it was sent or may already be saved

## M-phone: telling students without a message service

- [x] Messages to send today: tomorrow's lessons with the time, payments that are late or nearly due, exams of the coming week, students with lessons left and none booked; each opens in the SMS app of the office phone with the number and the words filled in, and the list remembers which were opened
- [x] Each instructor's plan for the next day as one message: times, students and cars; a changed plan shows as not sent
- [x] The receipt of a payment as an SMS or through any app that shares text
- [x] Taking a payment: what is due now or the whole rest in one tap, and the change to give back for cash
- [x] An agreement to sign at registration: the course, the fee, the dates of the parts, the rules of the school with room to add some, and both signatures
- [x] The booked lessons as a list for the student's phone
- [x] When the connection breaks while a form is being saved, the screen no longer claims that nothing was saved

## M-theory: practise for the theory exam

- [x] Theory questions of our own in Amharic, Afaan Oromo and English: road signs drawn here, who goes first, safety, the car; each with the answer and the reason, listed for the teacher and to print
- [x] Practice rounds of ten: answers mixed, the reason after each, weak topics and missed questions come back more often, results kept on the phone
- [ ] Open to students at `/practice` without an account, with a link to send (ready; it is switched on after a teacher has read the questions)

## M-pay: the people who teach

- [x] Pay of the instructors for any month: lessons and hours taught, a rate per lesson or per hour remembered on the phone, a bonus or an advance to take off, and a sheet to sign

## M-drawer: money that leaves the drawer without a sale

- [x] Expenses, what the owner took, what went to the bank and change put in are written down when they happen; a wrong one is struck out with a reason; expenses of the month by kind for owner and manager
- [x] The cash of the day takes them off in one figure and says how it was worked out, per person too, also on the printed closing sheet; everybody who only sees their own money sees their own moves
- [x] In the Excel export

## M-desk2: put right what was typed wrong, and moving lessons

- [x] A course, an instructor or a car typed wrong can be corrected (name, class, lessons, minutes, fee, phone, plate); students who are enrolled keep what they signed for
- [x] Receipt, agreement, training letter and the list of lessons in the student's language, whatever the screen is in; the phone remembers the choice
- [ ] A lesson moved in one step to another time, instructor or car, also when the course is fully booked. The screens are ready and appear once the change is in the database
- [ ] An instructor who is not coming: the lessons of the day handed out to who is free, with a proposal filled in. The screens are ready and appear once the change is in the database
- [x] Failed and no new date, or all lessons done and never sent to the exam: both lists stand under the exams, and in the messages with the words filled in
- [x] Proforma for a company or an office that sends people, from the school's own courses
- [ ] What a student still owes agreed again: other days, other parts or a lower price with the reason, so nobody is called late who was given more time. The screen is ready and appears once the change is in the database
- [x] The Excel file with everything also holds the extra lessons sold, when and why a student stopped, and (once they exist) moved lessons and new payment plans
- [x] At the end of the day everybody who came is marked in one tap, also without a network; who did not come is unticked first
