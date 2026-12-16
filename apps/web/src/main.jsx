import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
  useMutation,
} from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import {
  FileText,
  House,
  LayoutDashboard,
  ArrowDownLeft,
  Users,
  Package,
  BookOpen,
  Activity,
  Search,
  ChevronDown,
  Plus,
  Download,
  X,
  Landmark,
  Menu,
  LogOut,
  Sun,
  ShieldCheck,
  CircleHelp,
  ArrowRightLeft,
  Check,
  Clock3,
  CreditCard,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api, setCsrf, money, toPaise } from "./api";
import "./styles.css";
import {
  Builder,
  EditBuilder,
  PageLibrary,
  PublicCheckout,
} from "./collections";
import "./workspace-design.css";
import "./operations-design.css";
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 10000 } },
});
const navigation = [
  {
    group: "WORKSPACE",
    items: [
      { path: "", label: "Home", icon: House },
      { path: "overview", label: "Overview", icon: LayoutDashboard },
      { path: "activity", label: "Activity", icon: Activity },
    ],
  },
  {
    group: "COLLECTIONS",
    items: [
      { path: "payments", label: "Payments", icon: ArrowRightLeft },
      { path: "payment-pages", label: "Payment pages", icon: FileText },
      { path: "ledger", label: "Financial ledger", icon: BookOpen },
    ],
  },
  {
    group: "BUSINESS",
    items: [
      { path: "customers", label: "Customers", icon: Users },
      { path: "products", label: "Products & services", icon: Package },
    ],
  },
];
function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Landmark size={22} />
      </span>
      FinLedger
    </div>
  );
}
function WorkspaceHome({
  organization,
  writable,
  base,
  days,
  setDays,
  select,
}) {
  return (
    <div className="workspace-home">
      <header className="dashboard-heading">
        <div>
          <h1>{organization || "Your workspace"}</h1>
          <p>Track collections, transactions, and payment proof.</p>
        </div>
        <nav
          className="dashboard-shortcuts"
          aria-label="Choose a workspace destination"
        >
          <Link className="button-link" to="/payment-pages">
            Payment forms
          </Link>
          <Link className="button-link" to="/payments">
            Payments
          </Link>
          <Link className="button-link" to="/overview">
            Overview
          </Link>
          {writable && (
            <Link className="primary button-link" to="/payments/new">
              <Plus size={16} /> Create form
            </Link>
          )}
        </nav>
      </header>
      <Dashboard base={base} days={days} setDays={setDays} select={select} />
    </div>
  );
}
function ErrorMessage({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error instanceof Error ? error.message : "Something went wrong"}
    </p>
  ) : null;
}
function Auth({ onDone }) {
  const [register, setRegister] = useState(false);
  const mutation = useMutation({
    mutationFn: (data) =>
      api("/auth/" + (register ? "register" : "login"), data),
    onSuccess: (data) => {
      setCsrf(data.csrf);
      onDone();
    },
  });
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div className="auth-intro">
          <h1>A workspace for getting paid.</h1>
          <p>
            Create a payment form, share it with your customers, and track each
            payment through confirmation.
          </p>
          <div className="auth-features">
            <div>
              <FileText size={21} />
              <span>Shareable payment forms</span>
            </div>
            <div>
              <ArrowRightLeft size={21} />
              <span>UPI and hosted checkout</span>
            </div>
            <div>
              <BookOpen size={21} />
              <span>Payment history and receipts</span>
            </div>
          </div>
        </div>
      </section>
      <section className="auth-form">
        <div>
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <h2>{register ? "Start your workspace" : "Welcome back"}</h2>
          <p className="muted">
            {register
              ? "Create an account to organize your business finances."
              : "Sign in to your FinLedger account."}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate(
                Object.fromEntries(new FormData(event.currentTarget)),
              );
            }}
          >
            {register && (
              <>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    minLength={2}
                    autoComplete="name"
                  />
                </label>
                <label>
                  Business name
                  <input
                    name="organization"
                    required
                    minLength={2}
                    autoComplete="organization"
                  />
                </label>
              </>
            )}
            <label>
              Email address
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={register ? 12 : 1}
                autoComplete={register ? "new-password" : "current-password"}
              />
            </label>
            {register && (
              <small className="muted">Use at least 12 characters.</small>
            )}
            <ErrorMessage error={mutation.error} />
            <button className="primary wide" disabled={mutation.isPending}>
              {mutation.isPending
                ? "Please wait…"
                : register
                  ? "Create workspace"
                  : "Sign in"}
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => {
              setRegister(!register);
              mutation.reset();
            }}
          >
            {register
              ? "Already have an account? Sign in"
              : "New to FinLedger? Create an account"}
          </button>
        </div>
      </section>
    </main>
  );
}
function Modal({ open, close, title, children, drawer = false }) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={drawer ? "modal payment-drawer" : "modal"}
          aria-describedby={undefined}
        >
          <header>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close">
              <X size={20} />
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function RecordForm({ kind, base, close, refresh }) {
  const [operationKey] = useState(() => crypto.randomUUID());
  const customers = useQuery({
    queryKey: [base, "customer-picker"],
    queryFn: () => api(base + "/customers?size=100"),
    enabled: kind === "payments",
  });
  const mutation = useMutation({
    mutationFn: (values) => {
      const body = { ...values };
      if ("amount" in values) body.amount = toPaise(values.amount);
      return api(base + "/" + kind, body, operationKey);
    },
    onSuccess: () => {
      refresh();
      close();
    },
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate(Object.fromEntries(new FormData(event.currentTarget)));
      }}
    >
      {kind === "customers" && (
        <>
          <label>
            Customer name
            <input name="name" required minLength={2} maxLength={120} />
          </label>
          <label>
            Email address
            <input name="email" type="email" required />
          </label>
          <label>
            Phone number
            <input name="phone" maxLength={30} />
          </label>
        </>
      )}
      {kind === "products" && (
        <label>
          Product or service name
          <input name="name" required minLength={2} maxLength={120} />
        </label>
      )}
      {kind === "payments" && (
        <>
          <p className="notice">
            This creates a sandbox payment. Resolve its outcome from the payment
            details.
          </p>
          <label>
            Customer
            <select name="customer_id" required defaultValue="">
              <option value="" disabled>
                Select a customer
              </option>
              {customers.data?.items.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} · {customer.email}
                </option>
              ))}
            </select>
          </label>
          <ErrorMessage error={customers.error} />
          {customers.data?.total === 0 && (
            <p className="muted">Add a customer before recording a payment.</p>
          )}
          <label>
            Description
            <input name="description" required minLength={2} maxLength={500} />
          </label>
          <label>
            Payment method
            <select name="method">
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="cash">Cash</option>
            </select>
          </label>
        </>
      )}
      {kind !== "customers" && (
        <label>
          Amount in INR
          <input
            name="amount"
            inputMode="decimal"
            placeholder="0.00"
            required
            pattern="[0-9]+(\.[0-9]{1,2})?"
          />
        </label>
      )}
      <ErrorMessage error={mutation.error} />
      <footer>
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={mutation.isPending}>
          {mutation.isPending
            ? "Saving…"
            : "Create " +
              (kind === "customers"
                ? "customer"
                : kind === "products"
                  ? "product"
                  : "payment")}
        </button>
      </footer>
    </form>
  );
}
function Status({ state }) {
  if (state === "proof")
    return <span className="status pending">Proof received</span>;
  return (
    <span className={"status " + state}>
      {state === "captured" ? (
        <Check size={12} />
      ) : state === "pending" ? (
        <Clock3 size={12} />
      ) : null}
      {state === "captured" ? "Completed" : state}
    </span>
  );
}
function FinancialTable({ rows, kind, select }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {kind === "payments" ? (
              <>
                <th>Transaction</th>
                <th>Method</th>
                <th>Status</th>
                <th>Date</th>
                <th className="numeric">Amount</th>
              </>
            ) : kind === "customers" ? (
              <>
                <th>Customer</th>
                <th>Email address</th>
                <th>Phone</th>
                <th>Added</th>
              </>
            ) : kind === "products" ? (
              <>
                <th>Product / service</th>
                <th>Currency</th>
                <th className="numeric">Unit price</th>
              </>
            ) : kind === "ledger" ? (
              <>
                <th>Journal entry</th>
                <th>Debit account</th>
                <th>Credit account</th>
                <th className="numeric">Debit = Credit</th>
              </>
            ) : (
              <>
                <th>Event</th>
                <th>Resource</th>
                <th>Recorded at</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {kind === "payments" ? (
                <>
                  <td>
                    <button className="row-button" onClick={() => select(row)}>
                      <span className="transaction-icon">
                        <ArrowDownLeft size={17} />
                      </span>
                      <span>
                        <strong>{row.description}</strong>
                        <small>
                          {row.id.slice(0, 8).toUpperCase()} ·{" "}
                          {row.evidence === "upi_direct"
                            ? "Direct UPI"
                            : row.evidence === "razorpay_live"
                              ? "Razorpay"
                              : "Test payment"}
                        </small>
                      </span>
                    </button>
                  </td>
                  <td className="capitalize">
                    {row.method === "upi"
                      ? "UPI"
                      : row.method?.replace("_", " ")}
                  </td>
                  <td>
                    <Status
                      state={
                        row.upi_proof_received && row.state === "pending"
                          ? "proof"
                          : row.state
                      }
                    />
                  </td>
                  <td>
                    {new Date(row.created_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </td>
                  <td className="numeric strong">{money(row.amount ?? 0)}</td>
                </>
              ) : kind === "customers" ? (
                <>
                  <td>
                    <span className="customer-name">
                      <span className="avatar">
                        {row.name?.slice(0, 2).toUpperCase()}
                      </span>
                      <strong>{row.name}</strong>
                    </span>
                  </td>
                  <td>{row.email}</td>
                  <td>{row.phone || "—"}</td>
                  <td>{new Date(row.created_at).toLocaleDateString()}</td>
                </>
              ) : kind === "products" ? (
                <>
                  <td>
                    <strong>{row.name}</strong>
                  </td>
                  <td>INR</td>
                  <td className="numeric">{money(row.amount ?? 0)}</td>
                </>
              ) : kind === "ledger" ? (
                <>
                  <td>
                    <strong>{row.description}</strong>
                    <small>{row.source_id?.slice(0, 8)}</small>
                  </td>
                  <td>{row.debit_account}</td>
                  <td>{row.credit_account}</td>
                  <td className="numeric">{money(row.amount ?? 0)}</td>
                </>
              ) : (
                <>
                  <td>{row.action?.replaceAll(".", " · ")}</td>
                  <td className="mono">{row.resource_id?.slice(0, 12)}</td>
                  <td>{new Date(row.created_at).toLocaleString()}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty">
          <BookOpen size={28} />
          <h3>No records yet</h3>
          <p>Your workspace records will appear here as you create them.</p>
        </div>
      )}
    </div>
  );
}
function Dashboard({ base, days, setDays, select }) {
  const [source, setSource] = useState("live");
  const summary = useQuery({
    queryKey: [base, "overview", days, source],
    staleTime: 0,
    queryFn: () => api(base + "/overview?days=" + days + "&source=" + source),
  });
  const recent = useQuery({
    queryKey: [base, "recent", source],
    staleTime: 0,
    queryFn: () => api(base + "/payments?size=5&source=" + source),
  });
  if (summary.isPending)
    return (
      <div className="loading" role="status">
        Loading your financial overview…
      </div>
    );
  if (summary.error) return <ErrorMessage error={summary.error} />;
  const data = summary.data;
  return (
    <>
      <div className="report-tools">
        <h2>Payment performance</h2>
        <label className="report-field">
          Period
          <select
            aria-label="Reporting period"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </label>
        <label className="report-field">
          Payment data
          <select
            value={source}
            onChange={(event) => setSource(event.target.value)}
          >
            <option value="live">Live payments</option>
            <option value="test">Test payments</option>
          </select>
        </label>
      </div>
      <div className="metrics">
        {[
          {
            label: "Gross collections",
            value: money(data.captured),
            note: "Confirmed payments",
            icon: ArrowDownLeft,
          },
          {
            label: "Unconfirmed payments",
            value: money(data.pending),
            note: "Pending, including submitted proof",
            icon: Clock3,
          },
          {
            label: "Successful payments",
            value: String(data.captured_count),
            note: `${data.count} total payment attempts`,
            icon: CreditCard,
          },
          {
            label: "Proof to review",
            value: String(data.proof_count ?? 0),
            note: "Pending payments with a screenshot",
            icon: FileText,
            to: "/payments?status=proof&source=" + source,
          },
        ].map((metric) => (
          <section className="metric" key={metric.label}>
            <div className="metric-label">
              {metric.label}
              <metric.icon size={17} />
            </div>
            <h2>{metric.value}</h2>
            <small>
              {metric.to ? (
                <Link to={metric.to}>{metric.note}</Link>
              ) : (
                metric.note
              )}
            </small>
          </section>
        ))}
      </div>
      <div className="charts">
        <section className="panel collections">
          <div className="panel-heading">
            <div>
              <h2>Collections over time</h2>
              <p>Daily captured payments · INR</p>
            </div>
            <span className="legend">
              <i /> Gross collections
            </span>
          </div>
          {data.daily.length ? (
            <div
              className="chart"
              role="img"
              aria-label={"Collections total " + money(data.captured)}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.daily}
                  margin={{ top: 16, right: 16, bottom: 0, left: 0 }}
                >
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 4"
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(date) =>
                      new Date(date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })
                    }
                    axisLine={false}
                    tickLine={false}
                    minTickGap={30}
                    tick={{ fontSize: 12, fill: "#75808b" }}
                  />
                  <YAxis
                    tickFormatter={(value) => "₹" + value / 100000 + "k"}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#75808b" }}
                  />
                  <Tooltip
                    formatter={(value) => money(value)}
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--data-green)"
                    strokeWidth={2.5}
                    fill="var(--data-fill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty">Confirmed payments will appear here.</div>
          )}
          <details className="chart-data">
            <summary>View chart data</summary>
            <table>
              <tbody>
                {data.daily.map((item) => (
                  <tr key={item.date}>
                    <td>{item.date}</td>
                    <td>{money(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="panel methods">
          <div className="panel-heading">
            <div>
              <h2>Payment methods</h2>
              <p>Share of captured collections</p>
            </div>
          </div>
          <div className="method-total">
            <span>Total collected</span>
            <strong>{money(data.captured)}</strong>
          </div>
          <div className="stacked-bar">
            {data.methods.map((method, index) => (
              <div
                key={method.method}
                style={{
                  width: (method.amount / data.captured) * 100 + "%",
                  background: ["#24624b", "#d6a82c", "#8c7135", "#8aa99a"][
                    index % 4
                  ],
                }}
              />
            ))}
          </div>
          {data.methods.map((method, index) => (
            <div className="method-row" key={method.method}>
              <span>
                <i
                  style={{
                    background: ["#24624b", "#d6a82c", "#8c7135", "#8aa99a"][
                      index % 4
                    ],
                  }}
                />
                {method.method.replace("_", " ")}
              </span>
              <strong>
                {((method.amount / data.captured) * 100).toFixed(1)}%
              </strong>
            </div>
          ))}
          {!data.methods.length && (
            <p className="muted">No captured payments in this period.</p>
          )}
          <div className="method-foot">
            <ShieldCheck size={16} /> Calculated from workspace records
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent transactions</h2>
          </div>
          <NavLink className="button-link" to="/payments">
            View all transactions
          </NavLink>
        </div>
        <ErrorMessage error={recent.error} />
        {recent.isPending ? (
          <div className="loading">Loading transactions…</div>
        ) : (
          <FinancialTable
            rows={recent.data?.items ?? []}
            kind="payments"
            select={select}
          />
        )}
      </section>
    </>
  );
}
function Records({ base, kind, select }) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const isPayments = kind === "payments";
  const requestedFilters = new URLSearchParams(useLocation().search);
  const [status, setStatus] = useState(
    isPayments && requestedFilters.get("status") === "proof" ? "proof" : "all",
  );
  const requestedSource = requestedFilters.get("source");
  const [source, setSource] = useState(
    isPayments && (requestedSource === "live" || requestedSource === "test")
      ? requestedSource
      : "all",
  );
  const summary = useQuery({
    queryKey: [base, "overview", 30, source],
    queryFn: () => api(base + "/overview?days=30&source=" + source),
    enabled: isPayments,
    staleTime: 0,
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useQuery({
    queryKey: [base, kind, debounced, page, status, source],
    queryFn: () =>
      api(
        base +
          "/" +
          kind +
          "?search=" +
          encodeURIComponent(debounced) +
          "&page=" +
          page +
          (isPayments ? "&status=" + status + "&source=" + source : ""),
      ),
    refetchInterval: isPayments ? 15000 : false,
  });
  return (
    <>
      {isPayments && (
        <section
          className="transaction-summary"
          aria-label="Payments in the last 30 days"
        >
          <div className="summary-label">
            <span>Payment activity</span>
            <small>Last 30 days</small>
          </div>
          <div>
            <span>Collected</span>
            <strong>{summary.data ? money(summary.data.captured) : "—"}</strong>
          </div>
          <div>
            <span>Unconfirmed</span>
            <strong>{summary.data ? money(summary.data.pending) : "—"}</strong>
          </div>
          <div>
            <span>Transactions</span>
            <strong>{summary.data?.count ?? "—"}</strong>
          </div>
        </section>
      )}
      <section className={isPayments ? "panel transaction-panel" : "panel"}>
        {isPayments && (
          <div
            className="transaction-filters"
            role="group"
            aria-label="Filter by payment status"
          >
            {[
              ["all", "All transactions"],
              ["proof", "Proof received"],
              ["pending", "Pending"],
              ["captured", "Paid"],
              ["failed", "Failed"],
            ].map(([key, label]) => (
              <button
                type="button"
                key={key}
                aria-pressed={status === key}
                onClick={() => {
                  setStatus(key);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {["payments", "customers", "products"].includes(kind) && (
          <div className="table-toolbar">
            <label className="search-box">
              <Search size={17} />
              <input
                aria-label={isPayments ? "Search payments" : "Search records"}
                placeholder={
                  isPayments
                    ? "Search by title or reference…"
                    : "Search " + kind + "…"
                }
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            {isPayments && (
              <select
                aria-label="Payment source"
                value={source}
                onChange={(event) => {
                  setSource(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All sources</option>
                <option value="live">Live payments</option>
                <option value="test">Test payments</option>
              </select>
            )}
            <span className="muted" aria-live="polite">
              {query.data
                ? `${query.data.total} ${query.data.total === 1 ? "record" : "records"}`
                : ""}
            </span>
          </div>
        )}
        <ErrorMessage error={query.error} />
        {query.isPending ? (
          <div className="loading" role="status">
            Loading records…
          </div>
        ) : isPayments &&
          (status !== "all" || debounced || source !== "all") &&
          query.data?.items.length === 0 ? (
          <div className="empty">
            <Search size={26} />
            <h3>No matching transactions</h3>
            <p>Try another reference or change the filters.</p>
          </div>
        ) : (
          <FinancialTable
            rows={query.data?.items ?? []}
            kind={kind}
            select={select}
          />
        )}
        <div className="pagination">
          <span>Page {page}</span>
          <div>
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <button
              disabled={!query.data || page * 25 >= query.data.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
function Workspace({ me }) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const requestedOrg = new URLSearchParams(location.search).get("workspace");
  const [selectedOrg, setOrgId] = useState(me.organizations[0]?.id ?? "");
  const isEditing = location.pathname.startsWith("/payments/edit/");
  const isBuilder = location.pathname === "/payments/new" || isEditing;
  const orgId =
    isEditing && me.organizations.some((item) => item.id === requestedOrg)
      ? requestedOrg
      : selectedOrg;
  const [days, setDays] = useState(30);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("finledger-theme") || "system",
  );
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;
    };
    apply();
    media.addEventListener("change", apply);
    localStorage.setItem("finledger-theme", theme);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  const path = location.pathname.slice(1);
  const isHome = path === "";
  const current = navigation
    .flatMap((group) => group.items)
    .find((item) => item.path === path);
  const base = "/organizations/" + orgId;
  const org = me.organizations.find((item) => item.id === orgId);
  const writable = ["owner", "administrator", "finance_manager"].includes(
    org?.role ?? "",
  );
  function openPayment(row) {
    resolve.reset();
    setSelected(row);
  }
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: [base] });
  };
  const resolve = useMutation({
    mutationFn: (outcome) =>
      api(base + "/payments/" + selected?.id + "/simulate", {
        outcome,
      }),
    onSuccess: (row) => {
      setSelected(row);
      refresh();
    },
  });
  const logout = useMutation({
    mutationFn: () => api("/auth/logout", {}),
    onSuccess: () => {
      queryClient.clear();
      window.location.assign("/");
    },
  });
  if (!current && !isBuilder) return <Navigate to="/" replace />;
  return (
    <div className="shell">
      {mobileMenu && (
        <button
          className="nav-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}
      <aside className={mobileMenu ? "sidebar mobile-open" : "sidebar"}>
        <Link
          to="/"
          className="brand-home"
          aria-label="FinLedger home"
          onClick={() => setMobileMenu(false)}
        >
          <Brand />
        </Link>
        <div className="org-switch">
          <span className="workspace-icon">
            {(org?.name || "W").slice(0, 1).toUpperCase()}
          </span>
          <select
            aria-label="Organization"
            disabled={isEditing}
            value={orgId}
            onChange={(event) => {
              setOrgId(event.target.value);
              setSelected(null);
            }}
          >
            {me.organizations.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </div>
        <nav aria-label="Workspace navigation">
          {writable && (
            <NavLink
              to="/payments/new"
              className="rail-create"
              onClick={() => setMobileMenu(false)}
            >
              <Plus size={18} /> Create form
            </NavLink>
          )}
          {navigation.map((group) => (
            <div className="nav-group" key={group.group}>
              <span className="nav-heading">{group.group}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={"/" + item.path}
                  end
                  onClick={() => setMobileMenu(false)}
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="side-action" onClick={() => setHelp(true)}>
            <CircleHelp size={18} />
            Help & documentation
          </button>
          <label className="theme-select">
            <Sun size={16} />
            <select
              aria-label="Color theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              <option value="system">System theme</option>
              <option value="light">Light theme</option>
              <option value="dark">Dark theme</option>
            </select>
          </label>
          <div className="profile">
            <span className="avatar">{me.name.slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{me.name}</strong>
              <small className="capitalize">{org?.role}</small>
            </div>
            <button
              className="icon-button"
              aria-label="Sign out"
              onClick={() => logout.mutate()}
            >
              <LogOut size={17} />
            </button>
          </div>
          <ErrorMessage error={logout.error} />
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-toggle"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              <Menu size={20} />
            </button>
            {isHome ? (
              <span className="topbar-workspace">Workspace</span>
            ) : (
              <Link to="/" className="breadcrumb-home">
                Home
              </Link>
            )}
            <span aria-hidden="true">/</span>
            <strong>
              {isBuilder
                ? isEditing
                  ? "Edit form"
                  : "Create form"
                : current?.label}
            </strong>
          </div>
          <div className="topbar-right">
            {isBuilder && !mobileMenu && (
              <NavLink to="/overview" className="topbar-overview">
                <LayoutDashboard size={16} /> Overview
              </NavLink>
            )}
            <span className="currency-label">INR</span>
          </div>
        </header>
        <main className={isBuilder ? "content workspace-editor" : "content"}>
          {isHome ? (
            <WorkspaceHome
              organization={org?.name}
              writable={writable}
              base={base}
              days={days}
              setDays={setDays}
              select={openPayment}
            />
          ) : isBuilder ? (
            isEditing ? (
              <EditBuilder me={me} pageId={path.slice(14)} />
            ) : (
              <Builder key={orgId} me={me} initialOrg={orgId} />
            )
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <h1>
                    {path === "overview" ? "Business overview" : current?.label}
                  </h1>
                  <p>
                    {path === "overview"
                      ? "A clear picture of your payments and financial activity."
                      : path === "ledger"
                        ? "Balanced, immutable postings for every captured payment."
                        : path === "activity"
                          ? "A traceable history of changes in this workspace."
                          : path === "payment-pages"
                            ? "Publish forms, share links, and review responses."
                            : path === "payments"
                              ? "Review transactions and customer payment proof."
                              : path === "customers"
                                ? "Manage the people and businesses you collect from."
                                : "Manage items and prices for your business."}
                  </p>
                </div>
                <div className="heading-actions">
                  {writable && ["overview", "payments"].includes(path) && (
                    <Link className="primary button-link" to="/payments/new">
                      <Plus size={16} /> Create form
                    </Link>
                  )}
                  {["overview", "payments"].includes(path) && (
                    <a
                      className="button-link"
                      href={"/api/v1" + base + "/export"}
                    >
                      <Download size={15} />
                      Export
                    </a>
                  )}
                  {writable && ["customers", "products"].includes(path) && (
                    <button className="primary" onClick={() => setForm(path)}>
                      <Plus size={16} />
                      {path === "customers" ? "Add customer" : "Add product"}
                    </button>
                  )}
                </div>
              </div>
              {path === "payment-pages" ? (
                <PageLibrary base={base} />
              ) : path === "overview" ? (
                <Dashboard
                  base={base}
                  days={days}
                  setDays={setDays}
                  select={openPayment}
                />
              ) : (
                <Records
                  key={base + path + location.search}
                  base={base}
                  kind={path}
                  select={openPayment}
                />
              )}
            </>
          )}
        </main>
      </div>
      <Modal
        open={!!form}
        close={() => setForm(null)}
        title={
          form === "customers"
            ? "Add customer"
            : form === "products"
              ? "Add product or service"
              : "Create sandbox payment"
        }
      >
        {form && (
          <RecordForm
            kind={form}
            base={base}
            close={() => setForm(null)}
            refresh={refresh}
          />
        )}
      </Modal>
      <Modal
        open={!!selected}
        close={() => {
          setSelected(null);
          resolve.reset();
        }}
        title="Payment details"
        drawer
      >
        {selected && (
          <>
            <div className="detail-amount">
              {money(selected.amount ?? 0)}
              <Status
                state={
                  selected.upi_proof_received && selected.state === "pending"
                    ? "proof"
                    : selected.state
                }
              />
            </div>
            <dl>
              <dt>Description</dt>
              <dd>{selected.description}</dd>
              <dt>Payment ID</dt>
              <dd className="mono">{selected.id}</dd>
              <dt>Evidence</dt>
              <dd>
                {selected.evidence === "upi_direct"
                  ? "Direct UPI"
                  : selected.evidence === "razorpay_live"
                    ? "Razorpay"
                    : selected.evidence === "razorpay_test"
                      ? "Razorpay test"
                      : "Sandbox simulation"}
              </dd>
              {(selected.upi_claim || selected.provider_payment_id) && (
                <>
                  <dt>Payment reference</dt>
                  <dd className="mono">
                    {selected.upi_bank_reference ||
                      selected.upi_claim ||
                      selected.provider_payment_id}
                  </dd>
                </>
              )}
              <dt>Method</dt>
              <dd>{selected.method}</dd>
              <dt>Recorded</dt>
              <dd>{new Date(selected.created_at).toLocaleString()}</dd>
            </dl>
            <ErrorMessage error={resolve.error} />
            {selected.evidence === "upi_direct" &&
              (selected.upi_proof_received ? (
                <figure className="upi-evidence">
                  <figcaption>Customer payment screenshot</figcaption>
                  <a
                    href={
                      "/api/v1" +
                      base +
                      "/payments/" +
                      selected.id +
                      "/upi-proof"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <img
                      src={
                        "/api/v1" +
                        base +
                        "/payments/" +
                        selected.id +
                        "/upi-proof"
                      }
                      alt="Customer-submitted UPI screenshot"
                    />
                    <span>Open full-size screenshot</span>
                  </a>
                </figure>
              ) : (
                <p className="notice">
                  {selected.upi_claim
                    ? "Reference received. No screenshot attached."
                    : "No proof submitted yet."}
                </p>
              ))}
            {selected.state === "pending" &&
              writable &&
              selected.evidence === "sandbox" && (
                <>
                  <p className="notice">
                    Choose a sandbox outcome. Capture posts a balanced journal
                    entry atomically.
                  </p>
                  <footer>
                    <button
                      disabled={resolve.isPending}
                      onClick={() => resolve.mutate("failed")}
                    >
                      Simulate failure
                    </button>
                    <button
                      className="primary"
                      disabled={resolve.isPending}
                      onClick={() => resolve.mutate("captured")}
                    >
                      {resolve.isPending ? "Processing…" : "Simulate capture"}
                    </button>
                  </footer>
                </>
              )}
          </>
        )}
      </Modal>
      <Modal open={help} close={() => setHelp(false)} title="Using FinLedger">
        <p>
          Create a form to collect payments, then use Overview to follow
          collections. Open Payments to review a transaction or review a
          customer’s direct UPI payment proof.
        </p>
        <p>
          Captured payments create immutable journal entries. Collections are
          recorded as unallocated customer receipts until an accounting purpose
          is assigned.
        </p>
        <p>
          Data is stored by your connected API. Live provider processing and
          advanced financial workflows remain on the implementation roadmap.
        </p>
        <a href="/docs" target="_blank" rel="noreferrer">
          Open local API documentation
        </a>
      </Modal>
    </div>
  );
}
function AuthenticatedApp() {
  const navigate = useNavigate();
  const me = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const result = await api("/auth/me");
      setCsrf(result.csrf);
      return result;
    },
  });
  if (me.isPending) return <main className="loading">Opening FinLedger…</main>;
  if (!me.data)
    return (
      <Auth
        onDone={() => {
          navigate("/", { replace: true });
          void me.refetch();
        }}
      />
    );
  return <Workspace me={me.data} />;
}
function App() {
  const path = useLocation().pathname;
  if (path.startsWith("/pay/")) return <PublicCheckout token={path.slice(5)} />;
  return <AuthenticatedApp />;
}
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
