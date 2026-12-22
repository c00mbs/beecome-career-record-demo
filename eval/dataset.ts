/**
 * Held-out, fictional evaluation data. Every sentence was invented for this
 * demo; no real person, employer, resume, or job posting is represented.
 *
 * Labels were written by hand to describe what a human reader would conclude
 * from each text, NOT by running the extractor — so cases where the lexicon
 * or rules fall short show up as measured errors instead of being defined
 * away. Classification sentences share no text with src/training-data.ts.
 */
import type { EvidenceLabel } from "../src/record.ts";
import type { JobDocument, LabeledExample } from "../src/nlp.ts";

/** 40 held-out classification examples, 8 per category. */
export const CLASSIFICATION_TEST: LabeledExample[] = [
  // operations
  { label: "operations", text: "Opened and closed the store, supervised the evening shift and checked deliveries against orders." },
  { label: "operations", text: "Reorganised the stockroom so fast-selling lines were picked first during busy periods." },
  { label: "operations", text: "Planned rotas for weekend cover and arranged agency staff when absence spiked." },
  { label: "operations", text: "Checked expiry dates, rotated stock and recorded waste at the end of each shift." },
  { label: "operations", text: "Coordinated a stocktake across two warehouses and investigated count discrepancies." },
  { label: "operations", text: "Briefed the team each morning on targets, deliveries and safety issues." },
  { label: "operations", text: "Managed the goods-in bay, booking in pallets and labelling stock for the shelves." },
  { label: "operations", text: "Scheduled maintenance visits and kept equipment service records up to date." },
  // data-analysis
  { label: "data-analysis", text: "Extracted order history and charted monthly sales patterns for the buying team." },
  { label: "data-analysis", text: "Cleaned duplicate customer records and merged spreadsheets into one reporting table." },
  { label: "data-analysis", text: "Measured email campaign results and compared open rates across audience groups." },
  { label: "data-analysis", text: "Built a dashboard tracking website visits, sign-ups and conversion by channel." },
  { label: "data-analysis", text: "Tested whether a new checkout layout changed basket size using grouped results." },
  { label: "data-analysis", text: "Summarised survey responses into charts showing satisfaction scores over time." },
  { label: "data-analysis", text: "Joined delivery records to order data to find where delays were concentrated." },
  { label: "data-analysis", text: "Forecast weekly footfall from past patterns, weather and local events." },
  // software-engineering
  { label: "software-engineering", text: "Shipped a settings page in React and fixed accessibility issues in the form components." },
  { label: "software-engineering", text: "Added pagination and search filters to the admin interface, with tests for each filter." },
  { label: "software-engineering", text: "Debugged a memory leak in the background worker and added alerts for queue depth." },
  { label: "software-engineering", text: "Migrated the service to a new database version and verified backups restored correctly." },
  { label: "software-engineering", text: "Implemented password reset emails and rate limiting on the login endpoint." },
  { label: "software-engineering", text: "Reviewed code from junior developers and paired on tricky merge conflicts." },
  { label: "software-engineering", text: "Wrote a script to rename and compress uploaded images before storage." },
  { label: "software-engineering", text: "Profiled slow pages, added indexes and cut response times on the search route." },
  // finance
  { label: "finance", text: "Matched supplier invoices to delivery notes and queried price differences." },
  { label: "finance", text: "Prepared the quarterly VAT return figures from sales and purchase ledgers." },
  { label: "finance", text: "Chased late-paying clients and agreed repayment plans for overdue balances." },
  { label: "finance", text: "Counted the safe, reconciled card payments and banked the day's takings." },
  { label: "finance", text: "Checked staff expenses, coded receipts and prepared the payment run." },
  { label: "finance", text: "Compared actual spending with the department budget and wrote variance notes." },
  { label: "finance", text: "Raised sales invoices, allocated payments and sent monthly statements." },
  { label: "finance", text: "Calculated depreciation schedules for new equipment in the fixed asset register." },
  // customer-service
  { label: "customer-service", text: "Answered calls about missing parcels and rebooked deliveries for customers." },
  { label: "customer-service", text: "Listened to an upset shopper, apologised and arranged a replacement the same day." },
  { label: "customer-service", text: "Replied to online reviews and invited unhappy reviewers to contact the store." },
  { label: "customer-service", text: "Helped an elderly customer compare phone plans and set up her new handset." },
  { label: "customer-service", text: "Tracked a lost order through the courier system and kept the buyer updated." },
  { label: "customer-service", text: "Greeted visitors at reception, signed them in and directed them to meeting rooms." },
  { label: "customer-service", text: "Explained the returns policy and processed a refund to the original card." },
  { label: "customer-service", text: "Followed up support cases by email until each customer confirmed a fix." },
];

export interface ExtractionCase {
  text: string;
  /** Human-labelled (skill, evidence label) pairs a reader would conclude. */
  expected: { skill: string; label: EvidenceLabel }[];
}

/** 28 hand-labelled evidence-extraction cases. */
export const EXTRACTION_CASES: ExtractionCase[] = [
  { text: "Led inventory control across three stores and cut shrinkage by 18%.",
    expected: [{ skill: "Inventory control", label: "documented" }] },
  { text: "Responsible for purchasing and supplier contracts for seasonal ranges.",
    expected: [{ skill: "Vendor negotiation", label: "inferred" }] },
  { text: "Skills: SQL, Python, Microsoft Excel.",
    expected: [
      { skill: "SQL", label: "needs-confirmation" },
      { skill: "Python", label: "needs-confirmation" },
      { skill: "Spreadsheet modelling", label: "needs-confirmation" },
    ] },
  { text: "I have no experience with SQL and have not used Python.",
    expected: [
      { skill: "SQL", label: "needs-confirmation" },
      { skill: "Python", label: "needs-confirmation" },
    ] },
  { text: "Built dashboards and trend reports for regional managers.",
    expected: [{ skill: "Data analysis", label: "inferred" }] },
  { text: "Wrote SQL queries joining transaction tables to analyse weekly sales.",
    expected: [{ skill: "SQL", label: "documented" }] },
  { text: "Managed staff scheduling for a team of twenty and published rotas weekly.",
    expected: [{ skill: "Team scheduling", label: "documented" }] },
  { text: "Onboarding new starters and mentoring junior colleagues each month.",
    expected: [{ skill: "Training and coaching", label: "inferred" }] },
  { text: "Delivered staff training sessions for new checkout procedures.",
    expected: [{ skill: "Training and coaching", label: "documented" }] },
  { text: "Prepared the annual budget and explained forecast variance to directors.",
    expected: [{ skill: "Budget forecasting", label: "inferred" }] },
  { text: "Led budget forecasting for the department, improving accuracy by 9%.",
    expected: [{ skill: "Budget forecasting", label: "documented" }] },
  { text: "Processed invoices and reconciled accounts payable each Friday.",
    expected: [{ skill: "Bookkeeping", label: "inferred" }] },
  { text: "Ran health and safety audits and completed risk assessments.",
    expected: [{ skill: "Health and safety", label: "documented" }] },
  { text: "Enjoys hiking, photography and weekend football with friends.",
    expected: [] },
  { text: "Resolved customer complaints and handled difficult conversations at the desk.",
    expected: [
      { skill: "Customer service", label: "inferred" },
      { skill: "Conflict resolution", label: "inferred" },
    ] },
  { text: "Provided customer service at the returns desk, resolving complaints calmly.",
    expected: [{ skill: "Customer service", label: "documented" }] },
  { text: "Developed a REST API with endpoints for bookings and payments.",
    expected: [{ skill: "API development", label: "documented" }] },
  { text: "Familiar with JavaScript and TypeScript.",
    expected: [{ skill: "JavaScript", label: "needs-confirmation" }] },
  { text: "Automated weekly reports using Python scripts, saving 6 hours.",
    expected: [{ skill: "Python", label: "documented" }] },
  { text: "Negotiating with suppliers to agree delivery terms each quarter.",
    expected: [{ skill: "Vendor negotiation", label: "documented" }] },
  { text: "Handled cash handling and till reconciliation at close of business.",
    expected: [{ skill: "Cash handling", label: "documented" }] },
  { text: "Interested in project management and keen to learn more.",
    expected: [{ skill: "Project management", label: "needs-confirmation" }] },
  { text: "Coordinated project timelines, milestones and stakeholder updates for a refit.",
    expected: [{ skill: "Project management", label: "inferred" }] },
  { text: "Cut stock loss by introducing theft prevention checks at exits.",
    expected: [{ skill: "Loss prevention", label: "inferred" }] },
  { text: "Built spreadsheet models using pivot tables to compare pricing scenarios.",
    expected: [{ skill: "Spreadsheet modelling", label: "documented" }] },
  { text: "No formal training in statistical analysis, but keen to develop.",
    expected: [{ skill: "Statistical analysis", label: "needs-confirmation" }] },
  { text: "Led team coaching sessions and improved customer service scores by 12%.",
    expected: [
      { skill: "Training and coaching", label: "documented" },
      { skill: "Customer service", label: "documented" },
    ] },
  { text: "Experience includes bookkeeping, cash handling and customer support.",
    expected: [
      { skill: "Bookkeeping", label: "needs-confirmation" },
      { skill: "Cash handling", label: "needs-confirmation" },
      { skill: "Customer service", label: "needs-confirmation" },
    ] },
];

export interface MatchingCase {
  resume: string;
  jobs: JobDocument[];
  /** The job a human reader would rank first for this resume. */
  expectedTopJobId: string;
}

/** 8 fictional resume-to-job matching cases, 3 candidate jobs each. */
export const MATCHING_CASES: MatchingCase[] = [
  {
    resume: "Store operations manager. Led inventory control, staff scheduling and loss prevention across three retail sites. Trained team leaders, managed deliveries and shrinkage, and ran health and safety audits.",
    jobs: [
      { id: "store-ops", title: "Store Operations Manager", text: "Run daily store operations: inventory control, staff scheduling, deliveries, shrinkage and loss prevention. Coach team leaders and complete health and safety audits." },
      { id: "data-analyst", title: "Data Analyst", text: "Analyse sales data with SQL, build dashboards and statistical reports, and present trends to stakeholders." },
      { id: "backend-dev", title: "Backend Developer", text: "Build REST API services in Python, write automated tests, and deploy containerised applications." },
    ],
    expectedTopJobId: "store-ops",
  },
  {
    resume: "Data analyst. Wrote SQL queries over transaction tables, built dashboards and trend reports, and ran regression analysis on pricing data for regional managers.",
    jobs: [
      { id: "finance-clerk", title: "Finance Clerk", text: "Process invoices, reconcile ledgers, chase overdue payments and prepare month-end accounts." },
      { id: "insights-analyst", title: "Insights Analyst", text: "Query transaction data with SQL, maintain dashboards, analyse pricing trends and report findings to managers." },
      { id: "support-advisor", title: "Customer Support Advisor", text: "Answer customer enquiries by phone and email, resolve complaints and process refunds." },
    ],
    expectedTopJobId: "insights-analyst",
  },
  {
    resume: "Software engineer. Developed REST API endpoints in Python, wrote unit and integration tests, and deployed services with continuous integration.",
    jobs: [
      { id: "warehouse-lead", title: "Warehouse Team Leader", text: "Supervise picking and packing, schedule shifts and keep dispatch targets on track." },
      { id: "api-engineer", title: "API Engineer", text: "Design and build REST API endpoints, write automated tests and own deployment pipelines for backend services." },
      { id: "bookkeeper", title: "Bookkeeper", text: "Maintain ledgers, process accounts payable invoices and reconcile bank statements monthly." },
    ],
    expectedTopJobId: "api-engineer",
  },
  {
    resume: "Bookkeeper. Processed accounts payable invoices, reconciled bank statements and ledgers, prepared budget forecasts and chased overdue payments.",
    jobs: [
      { id: "accounts-assistant", title: "Accounts Assistant", text: "Reconcile ledgers and bank statements, process supplier invoices and support budget forecasting at month end." },
      { id: "front-end-dev", title: "Front End Developer", text: "Build web applications in JavaScript, style components and fix browser compatibility bugs." },
      { id: "sales-assistant", title: "Sales Assistant", text: "Greet shoppers, demonstrate products, upsell accessories and meet daily sales targets." },
    ],
    expectedTopJobId: "accounts-assistant",
  },
  {
    resume: "Customer service advisor. Resolved customer complaints by phone and email, handled difficult conversations, processed refunds and followed up support cases.",
    jobs: [
      { id: "data-entry", title: "Reporting Assistant", text: "Update spreadsheets, clean datasets and produce weekly trend reports for managers." },
      { id: "night-manager", title: "Night Operations Manager", text: "Supervise overnight stock replenishment, deliveries and store security checks." },
      { id: "service-advisor", title: "Customer Service Advisor", text: "Resolve customer complaints across phone and email, handle difficult conversations and process refunds and replacements." },
    ],
    expectedTopJobId: "service-advisor",
  },
  {
    resume: "Warehouse supervisor. Coordinated goods-in deliveries, cycle counts and stock levels, scheduled picking teams and cut stock loss with theft prevention checks.",
    jobs: [
      { id: "warehouse-supervisor", title: "Warehouse Supervisor", text: "Coordinate goods-in, cycle counts and stock levels; schedule picking teams and reduce stock loss." },
      { id: "payroll-officer", title: "Payroll Officer", text: "Calculate wages, deductions and pension contributions; prepare payroll journals and payslips." },
      { id: "web-designer", title: "Web Designer", text: "Design page layouts, choose typography and build responsive marketing pages." },
    ],
    expectedTopJobId: "warehouse-supervisor",
  },
  {
    resume: "Front end developer. Built web applications in JavaScript and TypeScript, wrote component tests and improved page accessibility and load times.",
    jobs: [
      { id: "support-engineer", title: "Support Engineer", text: "Diagnose customer software issues, escalate bugs and write help-centre articles." },
      { id: "ui-developer", title: "UI Developer", text: "Build accessible web application interfaces in TypeScript, write component tests and optimise page performance." },
      { id: "store-manager", title: "Store Manager", text: "Lead a retail team, manage inventory and budgets, and drive sales performance." },
    ],
    expectedTopJobId: "ui-developer",
  },
  {
    resume: "Training coordinator. Delivered staff training and team coaching, onboarded new starters, and maintained health and safety training records.",
    jobs: [
      { id: "training-coordinator", title: "Training Coordinator", text: "Deliver staff training, coach team leaders, onboard new starters and keep safety training records current." },
      { id: "credit-controller", title: "Credit Controller", text: "Chase overdue invoices, agree repayment plans and reconcile customer accounts." },
      { id: "systems-analyst", title: "Systems Analyst", text: "Analyse system requirements, model data flows and document integration specifications." },
    ],
    expectedTopJobId: "training-coordinator",
  },
];
