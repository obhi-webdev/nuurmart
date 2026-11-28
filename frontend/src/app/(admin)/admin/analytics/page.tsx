"use client";

// NUURMART_ANALYTICS_PAGE_V8

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Eye,
  Package,
  RefreshCw,
  Users
} from "lucide-react";
import { AdminWorkspace } from "../AdminWorkspace";
import "./analytics.css";

type Daily = {
  date: string;
  pageViews: number;
  productViews: number;
};

type AnalyticsData = {
  days: number;
  pageViews: number;
  uniqueVisitors: number;
  productViews: number;
  daily: Daily[];
};

const API = "/api";

export default function AnalyticsPage() {
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchAnalytics() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(
          `${API}/admin/analytics/overview?days=${days}`,
          {
            credentials: "include",
            cache: "no-store"
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load analytics"
          );
        }

        if (active) {
          setData(result.data as AnalyticsData);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Analytics request failed"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchAnalytics();

    return () => {
      active = false;
    };
  }, [days, revision]);

  const maxViews = Math.max(
    1,
    ...(data?.daily.map(item => item.pageViews) ?? [])
  );

  const metrics = [
    {
      label: "Total Page Views",
      value: data?.pageViews,
      icon: Eye
    },
    {
      label: "Unique Sessions",
      value: data?.uniqueVisitors,
      icon: Users
    },
    {
      label: "Product Views",
      value: data?.productViews,
      icon: Package
    }
  ];

  return (
    <AdminWorkspace
      title="Website Analytics"
      subtitle="NuurMart visitor performance"
    >
      <div className="nxa-page">
        <div className="nxa-heading">
          <div>
            <span className="nex-eyebrow">
              NUURMART / ANALYTICS
            </span>
            <h1>Website Analytics</h1>
            <p>
              Monitor real traffic and visitor engagement.
            </p>
          </div>

          <button
            type="button"
            className="nxa-refresh"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw size={16}/>
            Refresh
          </button>
        </div>

        <div className="nxa-toolbar">
          <div>
            <strong>Traffic Overview</strong>
            <p>Anonymous browser-session analytics</p>
          </div>

          <div className="nxa-range">
            <button
              type="button"
              className={days === 7 ? "active" : ""}
              onClick={() => setDays(7)}
            >
              7 Days
            </button>

            <button
              type="button"
              className={days === 30 ? "active" : ""}
              onClick={() => setDays(30)}
            >
              30 Days
            </button>
          </div>
        </div>

        {error && (
          <p className="nxa-error" role="alert">
            {error}
          </p>
        )}

        <div className="nxa-metrics">
          {metrics.map(metric => (
            <article className="nxa-card" key={metric.label}>
              <div className="nxa-icon">
                <metric.icon size={19}/>
              </div>

              <strong>
                {loading || !data
                  ? "—"
                  : metric.value?.toLocaleString("en-BD")}
              </strong>

              <span>{metric.label}</span>
            </article>
          ))}
        </div>

        <section className="nxa-chart-card">
          <div className="nxa-chart-heading">
            <div>
              <span className="nex-eyebrow">
                DAILY PERFORMANCE
              </span>
              <h2>Page Views Trend</h2>
            </div>
            <Activity size={21}/>
          </div>

          {loading ? (
            <div className="nxa-empty">
              Loading analytics...
            </div>
          ) : !data ? (
            <div className="nxa-empty">
              Analytics data unavailable.
            </div>
          ) : (
            <div
              className="nxa-chart"
              role="img"
              aria-label={`Daily page views over ${days} days`}
            >
              {data.daily.map(day => (
                <div
                  className="nxa-column"
                  key={day.date}
                  title={`${day.date}: ${day.pageViews} page views`}
                >
                  <div className="nxa-bar-area">
                    <span>
                      {day.pageViews > 0
                        ? day.pageViews
                        : ""}
                    </span>
                    <div
                      className="nxa-bar"
                      style={{
                        height: `${
                          day.pageViews
                            ? Math.max(
                                5,
                                day.pageViews / maxViews * 100
                              )
                            : 2
                        }%`
                      }}
                    />
                  </div>

                  <small>
                    {days === 7
                      ? day.date.slice(5)
                      : day.date.slice(8)}
                  </small>
                </div>
              ))}
            </div>
          )}

          <p className="nxa-footnote">
            Times grouped by UTC date. Product views count
            toward total page views. Analytics events expire
            after approximately 90 days.
          </p>
        </section>

        <section className="nxa-detail">
          <div>
            <span className="nex-eyebrow">INSIGHTS</span>
            <h2>Visitor Engagement</h2>
          </div>

          <div className="nxa-detail-grid">
            <article>
              <span>Product Page Views</span>
              <strong>
                {loading || !data
                  ? "—"
                  : data.productViews.toLocaleString("en-BD")}
              </strong>
            </article>

            <article>
              <span>Other Page Views</span>
              <strong>
                {loading || !data
                  ? "—"
                  : (
                      data.pageViews - data.productViews
                    ).toLocaleString("en-BD")}
              </strong>
            </article>

            <article>
              <span>Views per Session</span>
              <strong>
                {loading || !data
                  ? "—"
                  : data.uniqueVisitors > 0
                    ? (
                        data.pageViews /
                        data.uniqueVisitors
                      ).toFixed(2)
                    : "0.00"}
              </strong>
            </article>
          </div>
        </section>

        <p className="nxa-disclaimer">
          Session counts are estimates, not verified
          individual visitors. The tracking API has basic
          request throttling; bot traffic may still occur.
        </p>
      </div>
    </AdminWorkspace>
  );
}
