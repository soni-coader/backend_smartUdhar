# Smart Udhar (Udhar + Billing Cycle) - Complete Non-Technical Feature Report

## 1) App Ka Goal (Aapko kya fayda)
Smart Udhar ka main purpose ye hai ki aap **Udhar (credit) business** ko smoothly manage kar sako:
- Kisko kitna udhar diya / liya, uska **invoice banega**
- Kab tak payment aani hai, uska **milestone schedule** hoga
- Payment aayi ya nahi, uske basis par **reminders + notifications** milengi
- Business ki **reports (PDF/Excel)** easily nikal jayengi
- GST/Tax related simple calculations aur invoice-ready setup milta hai

Is guide ka tone bilkul “non-technical” hai—matlab aapko screen pe kya milega aur kaise kaam karega.

---

## 2) Login / Signup (Access Kaise Milega)
### A) Mobile OTP Login (User Friendly)
1. App me `Login` open karein
2. **Mobile number** daalein
3. OTP enter karein
4. Login ke baad dashboard open hoga

### B) Signup (Naya account)
1. `Signup` me jaayein
2. Mobile number verify karein
3. OTP se account create hoga
4. Dashboard me aane ke baad pehla step: **Business Profile setup**

> Tip: Agar aapko dashboard access na mile, to usually reason hota hai ki aapka **business profile/active business** set nahi hai.

---

## 3) Dashboard Entry Ka “Practical Flow” (Aapke kaam ke hisaab se)
Dashboard me jaate hi aapko do cheezon pe dhyan dena hota hai:
- **Active Business Profile** (kon sa business ka data dikhana hai)
- **Mobile number OTP login** (aapka account verified ho)

Iske baad aap modules start kar sakte hain: items, customers, invoice, payments, reports, etc.

---

## 4) Business Profile (D2) — Aapka Business Identity
Aap `Business List` me jaake multiple business profiles rakh sakte hain, aur jo business active hoga, uska data dashboard me use hoga.

### 4.1 Business List (Activate / View / Edit / Delete)
Screen me:
- Business table dikhata hai
- Har business ke liye: `Set Active / Activated`, `View`, `Edit`, `Delete`

Kaise use karein:
1. `Business List` open karein
2. Jis business ko chalu rakhna hai, uske `Set Active` pe click karein
3. `View` se business ka full detail dekhen
4. `Edit` se profile update karein
5. `Delete` tab karein jab aapko sure ho

### 4.2 Business Profile Create/Update (D2 Basic Details)
`Create Business Profile` page par fields:
- Business Name (required)
- GST Number (optional)
- City, District, State, Pincode (required)
- Address (invoice address)
- Email, Mobile (required)
- Short Bio (max 160)
- Industry Type (select ya add new)
- Social links (optional)
- Website (optional)
- Signature image (optional)
- Business logo image (optional)

Kaise kaam karega:
1. Required fields fill karein
2. Logo/signature optional hain, but invoice ke liye helpful
3. `Save Changes` / `Update Changes` kar dein
4. Aapko business list me wapas bhej diya jayega

> Tip: Business name aur address invoice pe directly effect karta hai.

---

## 5) Items / Products / Services (D3/D4) — Inventory Setup
Aapke items do type me manage hote hain:
- `Product` (inventory)
- `Service` (services)

### 5.1 Add Items / Services (D3 Product)
`Add Your Items` screen:
- Tabs: `Product` / `Service`
- Core fields:
  - Name
  - Category
  - Stock Quantity (Product) ya Service count
  - Unit
  - Minimum Quantity (low-stock threshold)
  - Sale Price
  - Purchase Price (Product ke liye; Service me zero ho sakta hai)
- Advanced fields (jab open karte hain):
  - HSN/SAC code (tax classification)
  - Tax rate (GST %)
  - Price type (with/without tax feel)
  - Billing date & Received date (optional)
  - Vendor name (optional)
  - Image upload (optional)

Extra user-friendly feature:
- Category/unit me `Add New` option
- Save button: `Save Product` / `Save Service`

### 5.2 Items List + Bulk Upload + Stock Update (D4 Product List)
`Items` page:
- Tabs: `Product` / `Service`
- Search: name/category
- Table ke actions:
  - `View` (detail modal)
  - `Edit`
  - `Delete`
  - `History` (stock change history)
  - `Add Stock` (stock update popup)

Bulk upload:
1. `Download Template` button
2. Excel/CSV file choose karein
3. `Upload Products` button

Stock update (Add Stock):
- Previous stock + Add new stock
- Notes
- Billing date / Received date (optional)
- Vendor name (optional)
- `Update Stock`

### 5.3 (Stock list area) D4 Stock List
Iska purpose aapko quick overview dena hota hai:
- Product/Service list
- Low stock indicator
- Export/PDF buttons (UI me dikhte hain)
- Stock update modal style UI

---

## 6) Customers (D6 + D6 Details) — Kisko Udhar par kaam karna hai
### 6.1 Add/Update Customer (D6 Add Customer)
`Add Customer` / `Update Customer` page:
- Required:
  - Name
  - Mobile
- Optional / support fields:
  - Email
  - Aadhaar
  - PAN
  - Street/Area (minidetails)
  - City, Tehsil, District, State (dropdown)
  - PIN
  - Address (invoice address)
  - Company Name
  - GST number
- Image upload (optional)
- Clear fields option (new customer case)

Kaise use karein:
1. Required fields fill karein
2. Address/invoice details set karein
3. GST/PAN/Aadhaar optional hain, but GST based invoices me helpful
4. `Create Customer` / `Update Customer`

### 6.2 Customer Details List (D6 Customer Details)
Customer list me:
- Search: name + mobile
- Table columns:
  - Unique ID
  - Name, Mobile, Email
  - Score card (Smart Score entry status)
  - City, State
- Actions:
  - `View` (customer detail modal)
  - `Edit`
  - `Delete`
  - `View Smart Score` (button)

Smart Score ka behavior:
- Agar score `-1` ho, to UI me note aata hai ki “smart score generate nahi hua / user new / udhar case complete nahi”.

Bulk upload:
- `Download Template`
- Excel/CSV choose
- `Upload Customers`

---

## 7) Staff / Team (D5) — Roles & Members
### 7.1 Staff Role Management (D5 Staff Role)
Screen me:
- Total staff
- Online now
- Role overview (dynamic based on members)
- Team Members list
  - Avatar + name + email
  - Role badge
  - Online status dot
  - Actions: `Edit`, `Delete`

Recent Activity section:
- Latest team join/update events dikhte hain

### 7.2 Staff Details (D5 Staff Details)
Add/Edit form me required:
- First Name
- Last Name
- Mobile Number
- Email Id
- Roles
- Address details: Pin, City, State
- Image upload optional

Actions:
- `Add Member` / `Update Member`
- Submit ke baad redirect staff role page

---

## 8) Invoice Creation (D7) — Udhar Cycle ka Core (Step C ke hisaab se)
> Aapke “Step C: Work Start (Udhar / Billing Cycle)” part ka goal ye hota hai:
> - Customer choose karna
> - Product/Service items add karna
> - Payment mode decide karna
> - Cash ho ya Debt (installments/milestones) ho, schedule banake invoice lock karna

### 8.1 Invoice Create ki Basic Flow
1. `Create Invoice` open karein
2. Customer selection
3. Product/Service add:
   - Quantity, unit
   - Sale price
   - Tax (GST) support (rate selection)
   - Totals auto calculate type experience
4. Additional charges / notes (agar add karne ka option ho)
5. Payment mode choose:
   - `Cash` (full payment)
   - `Debt` / `installments` style (milestones)

### 8.2 Debt / Milestone (Udhar Cycle) Ka User Workflow
Debt mode select karte hi:
1. Milestones ka list banega
2. Har milestone ke andar:
   - Milestone name/step
   - Amount
   - Due date
3. Aapko preview milega ke:
   - Total invoice kitna hai
   - Milestones ka timeline kya ban raha hai

### 8.3 Invoice Preview + Print/PDF
Invoice create/update ke baad:
- Preview screen dikhata hai
- Print / PDF download options hoti hain
- Different invoice format variants (multiple format buttons) user ko choose karne dete hain

---

## 9) Payment Collection (D8) — Udhar ka Payment “Capture” karna
### 9.1 Payment Collection List (D8 Payment Collection List)
Yahan aapko sari invoices dikhengi jinka payment collection pending/active hai.

Features:
- Summary cards:
  - Today’s collection
  - Total collection
- Search
- Pagination
- Actions per invoice:
  - `View`
  - `Edit`
  - `Delete`
  - `View Milestone` (payment collection screen me le jaata)

### 9.2 Payment Collection Screen (D8 Payment Collection)
Is screen ka direct purpose:
- Invoice ki details dikhana
- Customer profile + business profile dikhana
- Milestones list dikhana
- Ab payment “collect” karna

User steps:
1. Milestones list open hoti hai (jo due hain/jo pending hain)
2. Har milestone ke liye status:
   - Pending / Paid / etc (UI me colored badges dikhte hain)
3. Partial payment possible hota hai:
   - “Collect partial payment” type action
4. Receipt:
   - Full payment par “Generate Receipt” / “Download Receipt” option
   - History modal me past payments ka detail hota hai

### 9.3 Payment History (D8 View Payment History)
Invoice ki payment history screen:
- Paid total
- Partial payments breakup
- Notes
- Due dates / submitted dates
- Credit score related info (agar show ho)

---

## 10) Invoice View (D8_1) — Different Format me Dekhna
Invoice view screen ka purpose:
- Invoice ko different formats me show karna
- Zoom / pan experience type UI
- Print / PDF download

User workflow:
1. List se invoice open karein
2. Format select karein (Original/Format B/C/D type)
3. Print ya PDF download
4. Agar necessary ho to preview check karein

---

## 11) Expenses (D10) — Business Cost Record
### 11.1 Add/Edit Expense (D10 Expenses)
Expense form me:
- Date (datepicker)
- Expense Category (select)
- Item Name
- Amount
- Vendor name (optional)
- GST Applicable toggle:
  - On: GST % select
  - Off: GST skip
- Payment Mode (radio):
  - Cash/UPI/Bank/Other
- Notes / Attach bill (optional)
- Expense image upload (optional)

Validation style:
- Amount/category/item name required
- Image me size + minimum dimension checks type behavior

Submit:
- `Add Expense` / `Update Expense`
- Success par list me wapas ya reset form

---

## 12) Reports & Statement Download (D11) — PDF/Excel me Business Reports
`Download Comprehensive Business Reports` page me:
- Multiple report types:
  - Product Report
  - Customer Report
  - Staff Report
  - Invoice Report
  - Expense Report
- Formats:
  - PDF
  - Excel
- Filters:
  - Today
  - Weekly
  - Monthly
  - Custom (start date/end date)

User workflow:
1. Report card choose karein
2. Filter dropdown me time period set karein
3. PDF/Excel button click karein
4. Report generate hone tak loading toast dikh sakta hai

> Use cases:
> - Tax filing
> - Audit preparation
> - Business planning
> - Partner sharing

---

## 13) Smart Score (D9) — Customer Credit Monitoring
`Credit Score Management` screen:
- Summary cards:
  - Average score
  - Best performers
  - Low performers
  - Legal cases (if any)
- Gauge/chart view (avg distribution)

Collections call list:
- Customer name
- Amount due
- Next due date
- Mobile number

Best performers table:
- Score range (UI me category show hoti hai)
- On-time payments
- Total purchase
- Status badge

Low performers table:
- Delay / penalties area
- Action column shows warning type

---

## 14) Notifications (D13) — Reminder + Milestones + Low Stock
`Notifications` page me tabs:
1. Payment Reminders
2. Low Stock
3. Milestones
4. System
5. Reminder Logs

### 14.1 Payment Reminders
- Unpaid invoices list
- Status badge:
  - Overdue
  - Due Today
  - Pending
- Har entry me:
  - Customer name
  - Amount due
  - Last due date
  - Last reminder info
- Quick action buttons:
  - WhatsApp message link
  - SMS message link
  - Call link

### 14.2 Low Stock Alerts
- Low stock products list
- Level:
  - Critical / Low stock
- Message:
  - “Critical – Reorder immediately” type

### 14.3 Milestones
- Milestone updates list:
  - Customer
  - Step
  - Amount
  - Due date
  - Paid/Pending badge

### 14.4 System + Logs
- System notifications list:
  - Title + message + time
- Reminder success logs:
  - Delivered/Retry type badges (UI behavior)

---

## 15) GST Calculator (D14) — Quick Math + Breakdown
### 15.1 GST Calculator (Interactive)
Features:
- Expression input
- Result display
- “+ GST %” quick buttons:
  - +40%, +5%, +12%, +18%, +28%
- “- GST %” quick buttons:
  - -40%, -5%, etc
- Popup modal:
  - Base price
  - CGST/SGST split
  - GST amount
  - Total

History:
- Local history store hota hai (max 10)
- History me “View” and “Delete” options

### 15.2 GST Receipt Style (D14GstCalReceipt)
Ye screen GST breakdown + rounding show karta hai aur:
- “Add to Bill” button type option UI me hota hai

---

## 16) Settings (D12) — App Preferences + Payment Details + Invoice Theme
`Settings` page me sections:

### 16.1 SMS Credits & Communication
- Available SMS credits display
- “Buy more credits” button type UI
- Notification preferences:
  - WhatsApp (Verified) checkbox
  - SMS reminder checkbox
  - Daily reminder limit dropdown

### 16.2 Payment Setup
Aap apna:
- UPI ID
- Account holder name
- Account number
- IFSC code
- Bank name

save kar sakte hain (`Save Payment Setup`).

### 16.3 General Settings
- Business name
- Time zone:
  - IST / UTC
- Currency format:
  - INR / USD
- Language:
  - English / Hindi

Save action:
- `Save General Settings`

### 16.4 Invoice Customization
- Paper size
- Template theme
- Business logo upload
- Default terms/notes

Save action:
- `Save Invoice Settings`

### 16.5 Payment Reminder Settings
- Auto reminders enable/disable (checkbox)
- Reminder schedule options (radio):
  - On Due Date
  - 3 Days After Due
  - 7 Days Before Due

### 16.6 Help & Support shortcuts
- WhatsApp support button
- Email support button
- FAQ button (UI)

---

## 17) Invite & Share (D15)
`Invite & Share` page:
- Referral link display
- `Copy` button
- Share via device button
- Social share buttons:
  - Facebook
  - X (Twitter)
  - LinkedIn
  - Instagram
- Chat share options:
  - WhatsApp
  - Telegram

---

## 18) Updates (D17) — Smart Udhar MVP Release Status
Is page par:
- “Smart Udhar MVP Release” ka overview
- Version info (MVP build)
- Core features ready & tested
- Upcoming items list
- Footer message

---

## 19) Support & Help (D18)
`Support & Help` page:
- Contact options:
  - Email support
  - Call support (phone number)
  - Live chat text
- “Submit Ticket” button disabled (UI indicates not active yet)

---

## 20) Navbar Quick Utilities (User Experience)
Dashboard navbar me features:
- Sidebar toggle
- Translate widget (in-place translation concept)
- Calculator link
- Notifications entry
- Profile dropdown:
  - Logout

---

# 21) “Best Practical Workflow” (Udhar Cycle) — Simple Example
Aapke daily kaam ko easy banane ke liye ye pattern follow karein:

## Step 1: Customer + Items ready
- Customer add/verify
- Product/Service add + stock setup

## Step 2: Work Start / Invoice Creation (Step C)
1. Customer choose
2. Invoice me items add
3. Payment mode:
   - Cash: full pay
   - Debt: milestones set (due dates)
4. Preview check
5. Invoice save + PDF/print (agar zarurat)

## Step 3: Payment Collection (Jab payment aaye)
1. Payment Collection list me invoice open
2. Milestone ke hisaab se mark payment:
   - Partial/Full
3. Receipt generate/download
4. History me record confirm

## Step 4: Reminders + Low Stock alerts
- Notifications tab me:
  - Overdue/due today reminders
  - Milestones updates
  - Low stock alerts
- WhatsApp/SMS/Call links se fast action

---

## 22) Common “Non-Technical” Tips
- Invoice banane se pehle customer aur items setup karna best hota hai
- Debt mode me milestones ka due date clear rakhein, warna reminders mis-match feel ho sakta hai
- Reports download ke liye correct filter (Today/Weekly/Monthly/Custom) choose karein
- Settings me payment info aur invoice terms set kar dene se invoice look stable rehta hai
- Notification me WhatsApp/SMS/Call links use karke follow-up time bachata hai

---

## 23) Quick Navigation Map (Aapke liye)
- `Business Profile` : Business List + Create/Update profile
- `Customers` : Add customer + Customer details list
- `Items` : Add product/service + Product list + History + Stock update
- `Invoices` : D7 Create invoice
- `Payments` : D8 payment collection list + payment collection screen + history
- `Reports` : D11 statement download (PDF/Excel)
- `GST` : D14 GST calculator
- `Notifications` : D13 reminders/low stock/milestones/system/logs
- `Settings` : D12 payment setup + invoice customization + reminder preferences
- `Smart Score` : D9 credit score management
- `Support` : D18 support & help
- `Updates` : D17 updates page
- `Invite` : D15 invite & share

---

## End Note
Ye “non-technical feature report” aapke Smart Udhar app ke user-facing flows ko cover karta hai—jaise aap screen pe kaam karte hain, steps kaise follow hote hain, aur outcome kya hota hai.