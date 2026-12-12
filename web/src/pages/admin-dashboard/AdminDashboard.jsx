import React, { useEffect, useState } from "react";
import { useReadDashboardQuery } from "../../redux/services/admin.service";
import LineChart from "../../components/charts/LineChart";
import BarChart from "../../components/charts/BarChart";

const AdminDashboard = () => {
  const { data, isLoading, isError } = useReadDashboardQuery(30); // 30 days default
  const [days, setDays] = useState(30);

  useEffect(() => {
    // sync days state with query param if needed
    const urlParams = new URLSearchParams(window.location.search);
    const paramDays = urlParams.get("days");
    if (paramDays && Number.isFinite(Number(paramDays))) {
      setDays(Number(paramDays));
    }
  }, []);

  if (isLoading) {
    return <p>Loading dashboard…</p>;
  }
  if (isError || !data) {
    return <p className="text-danger">Failed to load dashboard data.</p>;
  }

  const { kpis, monthlyRevenue, ordersOverTime, statusDistribution, topProducts, categoryDistribution } = data;

  return (
    <div className="container py-5">
      <h1 className="mb-4 text-center">Admin Dashboard</h1>

      {/* KPI Cards */}
      <div className="row g-4 mb-5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="col-sm-12 md-6 lg-3 text-center">
            <div className="card" style={{ width: "100%" }}>
              <div className="card-body">
                <h5 className="card-title">{kpi.label}</h5>
                <p className="card-text h4">{kpi.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="row g-4">
        {/* Monthly Revenue Line Chart */}
        <div md={6} lg={4} className="mb-4">
          <h5 className="mb-3">Monthly Revenue (Last {days} days)</h5>
          <LineChart
            points={monthlyRevenue.map((r) => ({ label: r.label, value: r.value }))}
            label="Revenue"
          />
        </div>

        {/* Orders Over Time Line Chart */}
        <div md={6} lg={4} className="mb-4">
          <h5 className="mb-3">Orders Over Time (Last {days} days)</h5>
          <LineChart
            points={ordersOverTime.map((r) => ({ label: r.label, value: r.value }))}
            label="Orders"
          />
        </div>

        {/* Status Distribution Bar Chart */}
        <div md={12} lg={4} className="mb-4">
          <h5 className="mb-3">Status Distribution</h5>
          <BarChart
            data={statusDistribution.map((s) => ({ label: s.label, value: s.value }))}
            label="Orders per Status"
          />
        </div>

        {/* Top Products Bar Chart (by qty) */}
        <div md={12} lg={4} className="mb-4">
          <h5 className="mb-3">Top 5 Products by Quantity</h5>
          <BarChart
            data={topProducts.map((p) => ({ label: p.name, value: p.qty }))}
            label="Quantity Sold"
          />
        </div>

        {/* Category Distribution Bar Chart */}
        <div md={12} lg={4} className="mb-4">
          <h5 className="mb-3">Category Distribution</h5>
          <BarChart
            data={categoryDistribution.map((c) => ({ label: c.category, value: c.count }))}
            label="Product Count"
          />
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="mt-4">
        <div className="text-center">
          <select
            className="form-select w-auto d-inline-block"
            value={days}
            onChange={(e) => {
              const val = Number(e.target.value);
              setDays(val);
              // reload dashboard with new days param
              window.location.search = `?days=${val}`;
            }}
          >
            <option value={0}>All time</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 365 days</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
