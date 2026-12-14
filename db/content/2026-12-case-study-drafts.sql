-- Four case study drafts (is_published = false). Review in Admin → Case Studies, add real
-- numbers and the tech stack, then press Publish. Nothing here goes live until then.
INSERT INTO case_studies (title, slug, client, industry, summary, challenge, solution, results, tech_stack, metrics, cover_image, is_published)
VALUES
(
  $t$Wabtic: one WhatsApp inbox for the whole team$t$,
  'wabtic-whatsapp-crm',
  $t$Wabtic (Prowexa SaaS product)$t$,
  $t$Customer communication / SaaS$t$,
  $t$Businesses in India talk to customers on WhatsApp, but most still do it from staff members' personal phones. We built Wabtic, a WhatsApp CRM on the official WhatsApp Cloud API, so a team can handle every customer conversation from one shared dashboard.$t$,
  $t$For many small and mid-sized businesses, WhatsApp is the main sales and support channel. Enquiries arrive on whichever phone a customer happens to have the number for. When a salesperson is on leave or changes jobs, the conversation history leaves with the phone. Managers cannot see which enquiries were answered, which are waiting, or who promised a follow-up. Unofficial WhatsApp tools that automate personal accounts put the business number at risk of being blocked. The businesses we spoke to wanted something simple: one place where the whole team can see and answer customer messages, without breaking WhatsApp's rules.$t$,
  $t$We built Wabtic as a web-based CRM connected to the official WhatsApp Business Cloud API, so messages are sent and received through Meta's approved channel rather than a personal phone. Conversations from customers land in a single shared dashboard that the whole team can work from. Each customer becomes a contact record, so the next person who picks up the chat can see the earlier conversation instead of starting over. Automation handles the repetitive parts of messaging, so staff spend their time on the conversations that need a person. Because it runs in the browser, there is nothing to install on staff phones, and access stays with the business when people change roles.$t$,
  ARRAY[
    $t$Customer conversations are handled from one shared dashboard instead of individual phones.$t$,
    $t$Conversation history stays with the business when staff change roles or leave.$t$,
    $t$Messaging runs on the official WhatsApp Cloud API rather than unofficial automation of personal accounts.$t$,
    $t$Wabtic is live as a product at wabtic.com.$t$
  ],
  ARRAY['WhatsApp Cloud API'],
  '{}'::jsonb,
  NULL,
  false
),
(
  $t$Billing CRM: invoices, customers and payments in one place$t$,
  'billing-crm',
  $t$Prowexa Billing CRM$t$,
  $t$Retail & services / Billing$t$,
  $t$Businesses that invoice customers every day often keep invoices, customer details and payment follow-ups in different places. We built a Billing CRM that brings customer records, invoicing and payment tracking into a single application.$t$,
  $t$The businesses this product was designed for raise invoices daily. Before, invoices lived in one spreadsheet, customer details in another, and pending payments in a paper register or someone's memory. Answering simple questions took time: what has this customer bought, what do they still owe, and when did we last remind them? Totals had to be rebuilt by hand at the end of the month, and records drifted out of sync as different people updated different files. The owners wanted one dependable record instead of reconciling several.$t$,
  $t$We built a CRM where billing and customer management share the same data. Every invoice is created against a customer record, so the customer's full billing history is visible in one place. Payments are recorded against invoices, which makes pending amounts visible without manual reconciliation. Because invoices, customers and payments live in one application, the team works from the same up-to-date information instead of passing spreadsheets around, and month-end figures come from the system rather than being rebuilt by hand.$t$,
  ARRAY[
    $t$Invoices, customer history and pending payments are available in one application.$t$,
    $t$Each invoice is linked to its customer, so billing history no longer has to be pieced together from files.$t$,
    $t$Outstanding payments are visible at a glance instead of being tracked on paper.$t$
  ],
  ARRAY[]::text[],
  '{}'::jsonb,
  NULL,
  false
),
(
  $t$Dairy ERP: from manual registers to one system of record$t$,
  'dairy-erp',
  $t$Dairy businesses$t$,
  $t$Dairy / Agriculture$t$,
  $t$Dairy operations run on daily volumes, many small transactions and tight payment cycles, yet many still depend on handwritten registers. We built a Dairy ERP that digitises day-to-day operations, from collection to accounts, in one system.$t$,
  $t$A dairy handles a large number of small entries every single day, and each one affects what is paid out and what is billed. When those entries are kept in manual registers, every later step depends on copying figures correctly: totals, payments and reports all have to be worked out by hand. Mistakes are easy to make and slow to find, and preparing reports for the owner or for accounts takes hours. The dairy needed its daily operations, records and billing to come from one consistent source instead of several registers.$t$,
  $t$We built an ERP tailored to how a dairy actually works. Daily operations are entered once into the system, from collection through to accounts, so the same record feeds payments, billing and reports. Records are stored digitally and can be searched instead of leafed through, and reports come from the data already entered rather than being compiled by hand. Keeping operations, records and billing in one application removes the re-copying between registers that caused errors before.$t$,
  ARRAY[
    $t$Daily operations and accounts run from a single, consistent system of record.$t$,
    $t$Entries are recorded once and reused for payments, billing and reports.$t$,
    $t$Records are digital and searchable instead of being kept in paper registers.$t$
  ],
  ARRAY[]::text[],
  '{}'::jsonb,
  NULL,
  false
),
(
  $t$Hospital CRM: one view of every patient across departments$t$,
  'hospital-crm',
  $t$Hospitals & clinics$t$,
  $t$Healthcare$t$,
  $t$In many hospitals and clinics, patient details, appointments and follow-ups are tracked separately by each department. We built a Hospital CRM that keeps patient records, appointments and follow-ups organised in one place for the whole team.$t$,
  $t$When patient information is tracked manually, each department keeps its own version: the front desk has the appointment book, doctors have their notes, and follow-ups depend on someone remembering to call. Staff spend time asking each other for details that should already be on hand. Follow-up visits are easy to miss, and patients repeat the same information at every desk. The hospital team wanted a single, shared view of each patient and their upcoming visits.$t$,
  $t$We built a CRM around the patient record. Each patient has one profile that the team works from, with their appointments and follow-ups attached to it. Appointments are booked and seen in the system rather than in separate books, and follow-ups are recorded against the patient so upcoming visits are visible to the people who need to act on them. With patient details, appointments and follow-ups in one application, departments share the same information instead of keeping parallel records.$t$,
  ARRAY[
    $t$Staff work from one shared view of each patient and their upcoming visits.$t$,
    $t$Appointments and follow-ups are kept with the patient record instead of in separate books.$t$,
    $t$Departments no longer need to keep parallel, manual patient records.$t$
  ],
  ARRAY[]::text[],
  '{}'::jsonb,
  NULL,
  false
)
ON CONFLICT (slug) DO NOTHING
RETURNING title, is_published;
