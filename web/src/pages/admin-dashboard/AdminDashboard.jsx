import { useEffect, useState } from "react";
import { useReadDashboardQuery } from "../../redux/services/admin.service";
import LineChart from "../../components/charts/LineChart";
import BarChart from "../../components/charts/BarChart";

const KPI_LABELS = {
  totalProducts: "Products",
  totalCustomers: "Customers",
  activeCustomers: "Active Customers",
  lowStockCount: "Low Stock",
};

const METRIC_LABELS = {
  pendingOrders: "Pending Orders",
  completedOrders: "Completed Orders",
  cancelledOrders: "Cancelled Orders",
  revenue: "Revenue (delivered)",
  unitsSold: "Units Sold",
};

const formatPeriod = (value, granularity) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value ?? "");
  return granularity === "day"
    ? date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
};

const StatCard = ({ label, value }) => (
  <div className="col-6 col-lg-3">
    <div className="card h-100 text-center shadow-sm">
      <div className="card-body">
        <div className="text-muted small">{label}</div>
        <div className="h4 mb-0">{value}</div>
      </div>
    </div>
  </div>
);

const ChartCard = ({ title, hasData, children }) => (
  <div className="card shadow-sm h-100">
    <div className="card-body">
      <h5 className="card-title h6">{title}</h5>
      {hasData ? children : <p className="text-muted mb-0 small">Not enough data yet.</p>}
    </div>
  </div>
);

const AdminDashboard = () => {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError, error } = useReadDashboardQuery(days);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paramDays = urlParams.get("days");
    if (paramDays !== null && Number.isFinite(Number(paramDays))) {
      setDays(Number(paramDays));
    }
  }, []);

  if (isLoading) {
    return (
      <main className="container py-5">
        <div className="d-flex justify-content-center align-items-center gap-2 text-muted py-5">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          <span>Loading dashboard...</span>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="container py-5">
        <div className="alert alert-danger mb-0">
          {error?.data?.message || "Failed to load dashboard data."}
        </div>
      </main>
    );
  }

  const kpis = data.kpis ?? {};
  const orderMetrics = data.orderMetrics ?? {};
  const trends = data.trends ?? {};
  const recentOrders = data.recentOrders ?? [];
  const granularity = days > 0 && days <= 90 ? "day" : "month";

  const monthlyRevenue = (trends.monthlyRevenue ?? []).map((row) => ({
    label: formatPeriod(row.period, granularity),
    value: row.revenue,
  }));
  const ordersOverTime = (trends.ordersOverTime ?? []).map((row) => ({
    label: formatPeriod(row.period, granularity),
    value: row.count,
  }));
  const statusDistribution = (trends.statusDistribution ?? []).map((row) => ({
    label: row.status,
    value: row.count,
  }));
  const topProducts = (trends.topProducts ?? []).map((row) => ({
    label: row.productName || `#${row.productId}`,
    value: row.totalQty,
  }));
  const categoryDistribution = (trends.categoryDistribution ?? []).map((row) => ({
    label: row.category,
    value: row.count,
  }));

  return (
    <main className="container py-4 py-md-5">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <h1 className="h3 mb-0">Admin Dashboard</h1>
        <select
          className="form-select w-auto"
          value={days}
          onChange={(event) => {
            const value = Number(event.target.value);
            setDays(value);
            window.history.replaceState(null, "", `?days=${value}`);
          }}
          aria-label="Date range"
        >
          <option value={0}>All time</option>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 365 days</option>
        </select>
      </div>

      <div className="row g-3 mb-4">
        {Object.entries(KPI_LABELS).map(([key, label]) => (
          <StatCard key={key} label={label} value={kpis[key] ?? 0} />
        ))}
      </div>

      <div className="row g-3 mb-4">
        {Object.entries(METRIC_LABELS).map(([key, label]) => (
          <StatCard key={key} label={label} value={orderMetrics[key] ?? 0} />
        ))}
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <ChartCard
            title={`Monthly revenue (${days === 0 ? "all time" : `last ${days} days`})`}
            hasData={monthlyRevenue.length > 1}
          >
            <LineChart points={monthlyRevenue} label="Revenue" />
          </ChartCard>
        </div>

        <div className="col-12 col-lg-6">
          <ChartCard
            title={`Orders over time (${days === 0 ? "all time" : `last ${days} days`})`}
            hasData={ordersOverTime.length > 1}
          >
            <LineChart points={ordersOverTime} label="Orders" />
          </ChartCard>
        </div>

        <div className="col-12 col-lg-4">
          <ChartCard title="Status distribution" hasData={statusDistribution.length > 0}>
            <BarChart data={statusDistribution} label="Orders per status" />
          </ChartCard>
        </div>

        <div className="col-12 col-lg-4">
          <ChartCard title="Top 5 products by quantity" hasData={topProducts.length > 0}>
            <BarChart data={topProducts} label="Quantity sold" />
          </ChartCard>
        </div>

        <div className="col-12 col-lg-4">
          <ChartCard title="Category distribution" hasData={categoryDistribution.length > 0}>
            <BarChart data={categoryDistribution} label="Product count" />
          </ChartCard>
        </div>
      </div>

      <div className="card shadow-sm mt-4">
        <div className="card-body">
          <h5 className="card-title h6">Recent orders</h5>
          {recentOrders.length === 0 ? (
            <p className="text-muted mb-0 small">No orders yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Product</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Status</th>
                    <th scope="col">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="text-muted">#{order.id}</td>
                      <td>{order.productName || "-"}</td>
                      <td>{order.qty}</td>
                      <td className="text-capitalize">{order.status}</td>
                      <td>
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default AdminDashboard;
