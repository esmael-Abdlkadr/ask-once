# Decisions

## Plain code decides

A language model may read words, for example "up to ten percent, only Sara". It never decides. `packages/engine` decides with the saved rules, and the same question always gets the same answer.

## A number must be said

The server checks that the limit in a rule was in the owner's own words. If the model invents a number, the server uses the plain reader. If a client sends another number, the server refuses the rule.

## Not clear means: ask the owner

No rule, an ended rule, two rules that do not agree, or a missing number: the question goes to the owner. The app never guesses a yes.

## Rules never change

A changed rule is a new version. Old answers keep the version that they used, so the proof stays true. The database allows one active rule for each question and customer.

## The phone can send twice

The phone makes the question id. When the internet is bad, it sends the same question again and the server saves it once. Without internet the question waits on the phone and the screen says "No answer yet".

## An older week is the honest test

A rule made from last week looks good on last week. So the app also plays an older week that the rule never saw, and shows every question that still needs the owner.

## A question belongs to a deal only when it is clear

If the customer has exactly one open deal, the question is linked to it. With two open deals the app does not guess. The price is never saved twice: the deal keeps the first price, and the discount comes from the answered question. So the deal can always show why the price is lower.

## A won deal makes a customer

A lead becomes a customer when the first deal is won, and the deal is written under "What we agreed". Leads and customers are one table, so nothing is copied and no history is lost.

## Archive, not delete

Customers are archived. Their old questions are proof for answers that the team got. Deals and tasks can be deleted.

## Files are read in the browser

The browser reads the CSV file, finds the columns and shows them before anything is sent. The server checks every line again. A line with a known phone or email is not added twice. If a line has no phone and no email, the name counts. In the download, a cell that looks like a formula is made harmless.

## The team sees only its work

A team member sees and finishes their own tasks. The customer list and the deals are for the owner. The phone gets the names of the customers, because a question needs them.

## The server updates its database

When the server starts, it runs new migrations behind a lock, so two servers that start together do not disturb each other.

## An email leaves only when the owner presses send

The team can write a message to a customer, but only the owner sends it. The owner sees the address and the text first. An example company can never send.

## One email goes out once

The browser makes the id of an email. The server saves the email before it asks Gmail, so a double click or a second try finds the saved one. If Gmail does not answer, nobody knows if the email is out. Then the app says so and does not try again by itself.

## The app can send, not read

We ask Google only for the right to send. The key for Gmail is saved locked with AES-256-GCM, and the key for the lock is not in the database. "Disconnect" gives the key back to Google and deletes it.

## Sign-in goes through Google

There are no passwords in this app. Google sends a short code to the page, and the server changes it for the name and the address. A locked cookie makes sure that the answer belongs to the same browser. A sign-in ends after 30 days. "Sign out" ends it everywhere, also on the phone, because a phone can get lost.

## A real team

In a private company a code for the phone works once. A person who left cannot open the app any more, and their waiting questions and open tasks go to the owner. Their name stays, because old answers need it.

## The database protects private companies

Old example companies are removed. The database itself refuses to delete a private company, so an older version of the server cannot do it by mistake.

## The first real week

A private company has no invented numbers. "Last week" shows the questions that the owner really answered. Before that, the page shows the first steps.

## A phone is not a small computer

Below 760 pixels the app has its own layout: the pages are in a menu at the bottom, forms and menus come up from the bottom, one round button adds something, deals show one stage at a time, and the team gets links to send instead of codes to scan. `tests/e2e/phone-size.spec.ts` checks it, down to 360 pixels.

## Example companies

Every visitor without a sign-in gets a fresh copy with dates moved to last week. Copies do not see each other. A copy is removed after 30 days, and only the newest 1,000 stay, so the free database never fills up.

## One address online

Vercel serves the web app, the phone app as a page under `/phone`, and the server as one function. They share one address, so there is no cross-site access to allow. The database is Postgres at Neon, in the same city as the function. `tools/build-online.ts` makes the whole package, and the browser tests can run against it with `ONLINE_URL`.

## Not in this version

Reading email, WhatsApp, invoices, a calendar, phone calls, push messages, and more than one owner in a company. Reminders come only while the app is open.
