import { useEffect, useState } from "react";
import { motion, animate } from "framer-motion";
import { Link } from "react-router-dom";

import {
  Images,
  Users,
  Route,
  MessageSquare,
  ArrowUpRight,
  Plus,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

import adminApi from "./adminApi";

function AnimatedCounter({ value }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const animation = animate(0, value || 0, {
      duration: 1.3,
      onUpdate: (latest) => {
        setCount(Math.round(latest));
      },
    });

    return () => animation.stop();
  }, [value]);

  return <>{count.toLocaleString()}</>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .get("/dashboard")
      .then(({ data }) => setStats(data))
      .catch(() => setError("Unable to load dashboard"));
  }, []);

  if (error) return <p>{error}</p>;

  if (!stats) {
    return <div className="mp-skeleton" />;
  }

  const cards = [
    {
      title: "Total Exhibits",
      value: stats.totalExhibits,
      icon: Images,
      color: "#7c3aed",
    },
    {
      title: "Registered Visitors",
      value: stats.totalVisitors,
      icon: Users,
      color: "#d7da1d",
    },
    {
      title: "Museum Tours",
      value: stats.totalTours,
      icon: Route,
      color: "#d88b39",
    },
    {
      title: "Total Feedback",
      value: stats.totalFeedback,
      icon: MessageSquare,
      color: "#9463cc",
    },
  ];

  return (
    <>
      <div className="mp-page-heading">
        <div>
          <h1>Welcome back, Admin!</h1>
          <p>Here is what is happening at your museum.</p>
        </div>

        <Link to="/admin/exhibits" className="mp-primary">
          <Plus size={18} />
          Add Exhibit
        </Link>
      </div>

      <div className="mp-stat-grid">
        {cards.map((card, index) => (
          <motion.div
            className="mp-stat-card"
            key={card.title}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.12 }}
            whileHover={{ y: -6 }}
          >
            <div
              className="mp-stat-icon"
              style={{ color: card.color }}
            >
              <card.icon size={25} />
            </div>

            <p>{card.title}</p>

            <h2>
              <AnimatedCounter value={card.value} />
            </h2>

            <span className="mp-stat-footer">
              <ArrowUpRight size={15} />
              Database overview
            </span>
          </motion.div>
        ))}
      </div>

      <div className="mp-panel">
        <h2>Visitor Registrations</h2>
        <p className="mp-muted">Last seven days</p>

        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={stats.visitorAnalytics || []}>
            <defs>
              <linearGradient
                id="visitorGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#28785d"
                  stopOpacity={0.5}
                />

                <stop
                  offset="100%"
                  stopColor="#28785d"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="_id" />
            <YAxis allowDecimals={false} />
            <Tooltip />

            <Area
              type="monotone"
              dataKey="visitors"
              stroke="#28785d"
              strokeWidth={3}
              fill="url(#visitorGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mp-panel">
        <h2>Recent Exhibits</h2>

        <div className="mp-table-wrapper">
          <table className="mp-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Code</th>
                <th>Category</th>
              </tr>
            </thead>

            <tbody>
              {stats.recentExhibits.map((exhibit) => (
                <tr key={exhibit._id}>
                  <td>{exhibit.title}</td>
                  <td>{exhibit.code}</td>
                  <td>{exhibit.category}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}