/**
 * Fictional seed examples for the Naive Bayes category classifier.
 * Every sentence was invented for this demo; none describes a real person,
 * employer, or job posting. The held-out evaluation set lives in
 * eval/dataset.ts and shares no sentences with this file.
 */
import type { LabeledExample } from "./nlp.ts";

export const CATEGORIES = [
  "customer-service",
  "data-analysis",
  "finance",
  "operations",
  "software-engineering",
] as const;

export const TRAINING_EXAMPLES: LabeledExample[] = [
  // operations
  { label: "operations", text: "Managed daily store operations, staff rotas, stock deliveries and opening procedures across three sites." },
  { label: "operations", text: "Led inventory counts and reduced shrinkage by tightening stockroom procedures and delivery checks." },
  { label: "operations", text: "Coordinated shift scheduling, holiday cover and training for a team of twenty retail staff." },
  { label: "operations", text: "Supervised warehouse picking, packing and dispatch to meet same-day delivery targets." },
  { label: "operations", text: "Ran health and safety audits, risk assessments and equipment checks on the shop floor." },
  { label: "operations", text: "Negotiated supplier contracts and managed purchasing for seasonal stock ranges." },
  { label: "operations", text: "Improved warehouse layout and goods-in process, cutting unloading time for delivery lorries." },
  { label: "operations", text: "Planned staff rosters around peak trading hours and managed absence cover." },
  { label: "operations", text: "Oversaw loss prevention checks, till audits and stock loss investigations." },
  { label: "operations", text: "Delivered a store refit project on schedule, coordinating contractors and stock moves." },

  // data-analysis
  { label: "data-analysis", text: "Analysed sales data in SQL and built dashboards showing weekly revenue trends by region." },
  { label: "data-analysis", text: "Wrote database queries to extract customer records and cleaned the dataset for reporting." },
  { label: "data-analysis", text: "Built spreadsheet models with pivot tables to forecast demand and compare scenarios." },
  { label: "data-analysis", text: "Ran regression analysis on pricing data and presented statistical findings to managers." },
  { label: "data-analysis", text: "Created weekly reports tracking conversion rates, churn and campaign performance metrics." },
  { label: "data-analysis", text: "Queried transaction tables, joined datasets and validated totals against source systems." },
  { label: "data-analysis", text: "Used statistical tests to check whether a price change significantly affected sales volume." },
  { label: "data-analysis", text: "Automated data cleaning and chart production for monthly performance packs." },
  { label: "data-analysis", text: "Modelled customer segments from purchase history and measured response rates per segment." },
  { label: "data-analysis", text: "Tracked inventory metrics and produced trend reports highlighting slow-moving product lines." },

  // software-engineering
  { label: "software-engineering", text: "Built web applications in JavaScript with automated tests and continuous integration." },
  { label: "software-engineering", text: "Developed REST API endpoints and wrote integration tests for the payment service." },
  { label: "software-engineering", text: "Wrote Python services to process uploaded files and queue background jobs." },
  { label: "software-engineering", text: "Fixed production bugs, reviewed pull requests and refactored legacy front end code." },
  { label: "software-engineering", text: "Designed database schemas and migrations for a booking platform backend." },
  { label: "software-engineering", text: "Implemented authentication, session handling and role-based access in the web app." },
  { label: "software-engineering", text: "Deployed containerised services and monitored logs, errors and response times." },
  { label: "software-engineering", text: "Wrote unit tests and end-to-end tests covering checkout and account flows." },
  { label: "software-engineering", text: "Integrated third-party APIs for maps, payments and email delivery." },
  { label: "software-engineering", text: "Optimised slow queries and caching to reduce page load times for users." },

  // finance
  { label: "finance", text: "Prepared monthly accounts, reconciled ledgers and chased overdue invoices." },
  { label: "finance", text: "Built budget forecasts and explained variance between planned and actual spend." },
  { label: "finance", text: "Processed accounts payable, matched purchase orders and scheduled supplier payments." },
  { label: "finance", text: "Reconciled bank statements and investigated unmatched transactions at month end." },
  { label: "finance", text: "Maintained cash books, petty cash records and daily till reconciliations." },
  { label: "finance", text: "Produced profit and loss summaries and cashflow projections for directors." },
  { label: "finance", text: "Checked expense claims against policy and prepared payroll journals." },
  { label: "finance", text: "Modelled loan repayments and interest costs for capital purchase decisions." },
  { label: "finance", text: "Audited invoice pricing against contracts and recovered overcharged amounts." },
  { label: "finance", text: "Tracked departmental budgets and flagged overspend against forecast." },

  // customer-service
  { label: "customer-service", text: "Resolved customer complaints by phone and email, arranging refunds and replacements." },
  { label: "customer-service", text: "Handled customer enquiries about deliveries, returns and product availability." },
  { label: "customer-service", text: "De-escalated difficult conversations with unhappy customers at the service desk." },
  { label: "customer-service", text: "Answered support tickets, tracked cases and followed up until issues were closed." },
  { label: "customer-service", text: "Helped shoppers find products, explained warranties and processed exchanges." },
  { label: "customer-service", text: "Logged feedback from customers and passed recurring problems to the product team." },
  { label: "customer-service", text: "Managed a queue of live chat conversations while meeting response time targets." },
  { label: "customer-service", text: "Called customers about delayed orders and agreed new delivery arrangements." },
  { label: "customer-service", text: "Trained new starters on greeting customers and handling complaints calmly." },
  { label: "customer-service", text: "Processed returns, checked receipts and issued gift cards at the returns counter." },
];
