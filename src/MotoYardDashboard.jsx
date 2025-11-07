// =========================
// MotoYardDashboard.jsx (sem Tailwind)
// =========================
import React, { useEffect, useRef, useState } from "react";
import "./MotoYardDashboard.css";

// -------- Badge
const Badge = ({ label, tone = "neutral" }) => (
  <span className={`badge badge--${tone}`}>{label}</span>
);

const statusTone = (s) =>
  ({
    em_uso: "success",
    parada: "neutral",
    manutencao: "warning",
    fora_da_area: "danger",
  }[s] || "info");

// -------- YardMap (SVG)
const YardMap = ({ motos = [], width = 800, height = 420, zones = [] }) => {
  const toneColor = {
    success: "#16a34a",
    neutral: "#6b7280",
    warning: "#ca8a04",
    danger: "#dc2626",
    info: "#2563eb",
  };
  return (
    <div className="map-wrapper">
      <svg viewBox={`0 0 ${width} ${height}`} className="map-svg">
        <rect
          x="8"
          y="8"
          width={width - 16}
          height={height - 16}
          rx="24"
          className="map-bg"
        />
        {zones.map((z, i) => (
          <rect
            key={i}
            x={z.x * width}
            y={z.y * height}
            width={z.w * width}
            height={z.h * height}
            rx="12"
            className="map-zone"
          />
        ))}
        {motos.map((m) => {
          const x = m.cx * width;
          const y = m.cy * height;
          const tone = statusTone(m.status);
          const color = toneColor[tone] || toneColor.info;
          return (
            <g key={m.id}>
              <circle cx={x} cy={y} r={8} fill={color} opacity="0.9" />
              <text x={x + 12} y={y + 4} fontSize="12" className="map-label">
                #{m.id}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// -------- StatCard
const StatCard = ({ title, value, helper }) => (
  <div className="card kpi-card">
    <div className="kpi-title">{title}</div>
    <div className="kpi-value">{value}</div>
    {helper && <div className="kpi-helper">{helper}</div>}
  </div>
);

// -------- AlertItem
const AlertItem = ({ a }) => (
  <div className="card alert-item">
    <div className="alert-left">
      <Badge
        label={(a.level || "info").toUpperCase()}
        tone={
          a.level === "high"
            ? "danger"
            : a.level === "medium"
            ? "warning"
            : "info"
        }
      />
    </div>
    <div className="alert-body">
      <div className="alert-title">{a.title}</div>
      <div className="alert-desc">{a.desc}</div>
      <div className="alert-ts">{new Date(a.ts).toLocaleString()}</div>
    </div>
  </div>
);

export default function MotoYardDashboard() {
  const [snapshot, setSnapshot] = useState({
    motos: [],
    alerts: [],
    totals: {
      em_uso: 0,
      parada: 0,
      manutencao: 0,
      fora_da_area: 0,
      total: 0,
    },
  });
  const [conn, setConn] = useState("connecting");
  const wsRef = useRef(null);

  useEffect(() => {
    const wsUrl =
      (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host.replace(/:\d+$/, ":8000") +
      "/ws";
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    ws.onopen = () => setConn("connected");
    ws.onclose = () => setConn("disconnected");
    ws.onerror = () => setConn("error");
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.type === "snapshot") setSnapshot(data.payload);
      } catch {}
    };
    return () => ws.close();
  }, []);

  const motos = snapshot.motos || [];
  const alerts = (snapshot.alerts || []).slice(0, 10);
  const totals = snapshot.totals || {};

  const connBadge =
    conn === "connected" ? (
      <Badge label="Tempo real: conectado" tone="success" />
    ) : conn === "connecting" ? (
      <Badge label="Conectando..." tone="info" />
    ) : (
      <Badge label="Tempo real: offline" tone="danger" />
    );

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <div>
            <h1 className="title">Pátio – Visão de Motos</h1>
            <p className="subtitle">
              Localização, estado e alertas em tempo real
            </p>
          </div>
          <div>{connBadge}</div>
        </header>

        <section className="kpis">
          <StatCard title="Total" value={totals.total || motos.length} />
          <StatCard title="Em uso" value={totals.em_uso || 0} />
          <StatCard title="Parada" value={totals.parada || 0} />
          <StatCard title="Manutenção" value={totals.manutencao || 0} />
          <StatCard title="Fora da área" value={totals.fora_da_area || 0} />
        </section>

        <section className="grid">
          <div className="grid-main card">
            <div className="section-head">
              <div className="section-title">Mapa do Pátio</div>
              <div className="legend">
                <span className="dot dot--green" /> Em uso
                <span className="dot dot--gray" /> Parada
                <span className="dot dot--yellow" /> Manutenção
                <span className="dot dot--red" /> Fora da área
              </div>
            </div>
            <YardMap motos={motos} zones={snapshot.zones || []} />
          </div>

          <aside className="grid-side card">
            <div className="section-title">Alertas Recentes</div>
            <div className="alerts-list">
              {alerts.length === 0 && <div className="muted">Sem alertas.</div>}
              {alerts.map((a, i) => (
                <AlertItem key={i} a={a} />
              ))}
            </div>
          </aside>
        </section>

        <section className="card">
          <div className="section-title">Motos</div>
          <div className="motos-grid">
            {motos.map((m) => (
              <div key={m.id} className="moto-card">
                <div className="moto-head">
                  <div className="moto-id"># {m.id}</div>
                  <Badge
                    label={(m.status || "").replace(/_/g, " ")}
                    tone={statusTone(m.status)}
                  />
                </div>
                <div className="moto-meta">
                  Conf: {(m.conf || 0).toFixed(2)} • Área:{" "}
                  {(m.area || 0).toFixed(2)}
                </div>
                <div className="moto-meta">
                  Pos: {(m.cx * 100).toFixed(1)}%, {(m.cy * 100).toFixed(1)}%
                </div>
                {m.note && <div className="moto-note">{m.note}</div>}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
