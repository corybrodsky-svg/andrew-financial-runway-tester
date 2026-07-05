# Andrew Financial Runway Tester

This is a simple static web app for testing the Financial Runway concept without needing to understand spreadsheet formulas.

It is a standalone Andrew tester. It is not connected to CFSP, banks, payment accounts, or any production system.

## Demo Data Only

All starting numbers are fake Andrew demo data. Do not enter private financial information unless you are intentionally testing a local copy and understand that the app stores edits in this browser's local storage.

The app does not include Cory's real financial numbers.

## How Andrew Should Test It

1. Open `index.html`.
2. Start on **Start Here**.
3. Enter cash on hand.
4. Set the protected buffer.
5. Pick a cover-through date.
6. Review the **Dashboard** for cash available, must-pay bills, expected income, projected gap/surplus, days covered, and next safest move.
7. Edit sample bills, income, and credit card minimums.
8. Try the **What-If Simulator**.
9. Track possible actions in **Money Moves**.
10. Use **Copy summary** or **Tester Feedback** to share notes.

Monthly recurring bills and credit card minimums are counted for every due date that falls between today and the selected cover-through date.

## Local Open Instructions

No install is required.

Open this file in a browser:

```text
index.html
```

If browser security settings block local clipboard features, run it from a simple local web server instead:

```text
python3 -m http.server 4173
```

Then open:

```text
http://127.0.0.1:4173/
```

## Feedback Instructions

Use the **Tester Feedback** section to write:

- what felt clear
- what felt confusing
- what would make the tool more useful
- whether Andrew would use it again

Then click **Copy feedback** and send the copied report.
