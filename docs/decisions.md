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

## Nothing leaves the app

This version saves messages to customers. It does not send them.

## Example companies

Every visitor gets a fresh copy with dates moved to last week. Copies do not see each other. A copy is removed after 30 days, and only the newest 1,000 stay, so the free database never fills up.

## One address online

Vercel serves the web app, the phone app as a page under `/phone`, and the server as one function. They share one address, so there is no cross-site access to allow. The database is Postgres at Neon, in the same city as the function. `tools/build-online.ts` makes the whole package, and the browser tests can run against it with `ONLINE_URL`.

## Not in this version

Real WhatsApp and email, invoices, a calendar, phone calls, push messages, real accounts with passwords, and import of a company's own messages.
