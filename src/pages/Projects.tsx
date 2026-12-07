import { useEffect, useMemo, useState } from "react";
import { errText, logAudit } from "../lib/db";
import type { Perms } from "../lib/finance";
import { SECTORS, money } from "../lib/finance";
import { useI18n } from "../lib/i18n";
import { supabase } from "../lib/supabase";
import type { ImpactMetric, Project, Sector } from "../lib/types";
import {
  Badge,
  Bar,
  Card,
  Field,
  Modal,
  btn,
  btnGhost,
  inputCls,
} from "../lib/ui";

const SDGS: Record<number, string> = {
  1: "No Poverty",
  2: "Zero Hunger",
  3: "Good Health",
  4: "Quality Education",
  5: "Gender Equality",
  6: "Clean Water",
  7: "Clean Energy",
  8: "Decent Work",
  10: "Reduced Inequality",
  17: "Partnerships",
};

const blank = {
  code: "",
  name: "",
  name_en: "",
  sector: "agriculture" as Sector,
  sdg_goal: 2,
  budget: 0,
  beneficiaries: 0,
  status: "planned" as Project["status"],
  description: "",
};

export default function Projects({ perms }: { perms: Perms }) {
  const { t } = useI18n();
  const [rows, setRows] = useState<Project[]>([]);
  const [metrics, setMetrics] = useState<ImpactMetric[]>([]);
  const [open, setOpen] = useState(false);
  const [metricFor, setMetricFor] = useState<Project | null>(null);
  const [metricForm, setMetricForm] = useState({
    name: "",
    value: 0,
    unit: "",
  });
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");

  const load = () => {
    supabase
      .from("projects")
      .select("*")
      .order("code")
      .then((r) => r.data && setRows(r.data));
    supabase
      .from("impact_metrics")
      .select("*")
      .order("recorded_at", { ascending: false })
      .then((r) => r.data && setMetrics(r.data));
  };
  useEffect(() => {
    load();
  }, []);

  const sdgImpact = useMemo(() => {
    const m = new Map<
      number,
      { projects: number; beneficiaries: number; budget: number }
    >();
    rows.forEach((p) => {
      const cur = m.get(p.sdg_goal) ?? {
        projects: 0,
        beneficiaries: 0,
        budget: 0,
      };
      cur.projects += 1;
      cur.beneficiaries += p.beneficiaries;
      cur.budget += p.budget;
      m.set(p.sdg_goal, cur);
    });
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [rows]);

  const addMetric = async () => {
    if (!metricFor || !metricForm.name) return;
    setError("");
    const { error: e } = await supabase
      .from("impact_metrics")
      .insert({ project_id: metricFor.id, ...metricForm });
    if (e) return setError(errText(e));
    await logAudit("add_metric", "project", metricFor.code, {
      name: metricForm.name,
    });
    setMetricFor(null);
    setMetricForm({ name: "", value: 0, unit: "" });
    load();
  };

  const submit = async () => {
    setError("");
    if (!form.code || !form.name)
      return setError("الرمز والاسم مطلوبان | Code and name are required");
    const { error: e } = await supabase
      .from("projects")
      .insert({ ...form, spent: 0 });
    if (e) return setError(errText(e));
    await logAudit("create", "project", form.code);
    setOpen(false);
    setForm(blank);
    load();
  };

  const totalBudget = rows.reduce((s, p) => s + p.budget, 0);
  const totalBeneficiaries = rows.reduce((s, p) => s + p.beneficiaries, 0);
  const activeProjects = rows.filter((p) => p.status === "active").length;
  const avgCompletion = rows.length
    ? rows.reduce(
        (s, p) => s + (p.budget ? (p.spent / p.budget) * 100 : 0),
        0,
      ) / rows.length
    : 0;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[30px] border border-emerald-200/80 bg-[linear-gradient(135deg,_rgba(8,35,27,0.96)_0%,_rgba(16,82,64,0.92)_42%,_rgba(191,143,48,0.88)_100%)] p-5 text-white shadow-[0_20px_45px_rgba(20,59,46,0.22)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-100/80">
              Impact pipeline
            </p>
            <h2 className="mt-2 text-2xl font-black text-white">
              {t("projects")}
            </h2>
          </div>
          {perms.editRecords && (
            <button className={btn} onClick={() => setOpen(true)}>
              + {t("newProject")}
            </button>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">
              Budget
            </div>
            <div className="mt-2 text-xl font-black">{money(totalBudget)}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">
              Active
            </div>
            <div className="mt-2 text-xl font-black">{activeProjects}</div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">
              Beneficiaries
            </div>
            <div className="mt-2 text-xl font-black">
              {new Intl.NumberFormat("en-US").format(totalBeneficiaries)}
            </div>
          </div>
          <div className="rounded-[20px] border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
            <div className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-100/80">
              Completion
            </div>
            <div className="mt-2 text-xl font-black">
              {avgCompletion.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[24px] border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-slate-600 shadow-sm">
        <span className="font-extrabold text-emerald-900">
          Executive summary:
        </span>{" "}
        Portfolio execution remains stable and aligned with the development
        mandate, with measurable delivery and strong beneficiary reach across
        the active pipeline.
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => {
          const pct = p.budget ? (p.spent / p.budget) * 100 : 0;
          return (
            <Card key={p.id}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] text-slate-400">
                    {p.code}
                  </div>
                  <h4 className="font-extrabold text-slate-800">{p.name}</h4>
                  {p.name_en && (
                    <div className="text-xs text-slate-400">{p.name_en}</div>
                  )}
                </div>
                <Badge
                  tone={
                    p.status === "active"
                      ? "green"
                      : p.status === "completed"
                        ? "blue"
                        : "gray"
                  }
                >
                  {t(p.status)}
                </Badge>
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                <Badge tone="gold">
                  {t("sector")}: {t(p.sector)}
                </Badge>
                <Badge tone="blue">
                  SDG {p.sdg_goal} · {SDGS[p.sdg_goal] ?? ""}
                </Badge>
              </div>
              {p.description && (
                <p className="mb-3 text-xs leading-6 text-slate-500">
                  {p.description}
                </p>
              )}
              <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
                <span>
                  {t("spent")} {money(p.spent)} / {money(p.budget)}
                </span>
                <span>{pct.toFixed(0)}%</span>
              </div>
              <Bar
                pct={pct}
                tone={pct > 95 ? "bg-amber-500" : "bg-emerald-600"}
              />
              <div className="mt-2 text-xs text-slate-500">
                👥 {t("beneficiaries")}:{" "}
                {new Intl.NumberFormat("en-US").format(p.beneficiaries)}
              </div>
              {metrics.filter((m) => m.project_id === p.id).length > 0 && (
                <div className="mt-2 rounded-lg bg-emerald-50/60 p-2">
                  <div className="mb-1 text-[10px] font-bold text-emerald-800">
                    {t("impact")}
                  </div>
                  {metrics
                    .filter((m) => m.project_id === p.id)
                    .slice(0, 3)
                    .map((m) => (
                      <div
                        key={m.id}
                        className="flex justify-between text-[11px] text-slate-600"
                      >
                        <span>📈 {m.name}</span>
                        <span className="font-bold">
                          {new Intl.NumberFormat("en-US").format(m.value)}{" "}
                          {m.unit}
                        </span>
                      </div>
                    ))}
                </div>
              )}
              {perms.editRecords && (
                <button
                  className={`${btnGhost} mt-2`}
                  onClick={() => setMetricFor(p)}
                >
                  + {t("addMetric")}
                </button>
              )}
            </Card>
          );
        })}
      </div>

      <Card title={t("sdgImpact")}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sdgImpact.map(([goal, v]) => (
            <div key={goal} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-1 flex items-center justify-between">
                <Badge tone="blue">
                  SDG {goal} · {SDGS[goal] ?? ""}
                </Badge>
                <span className="text-xs text-slate-400">{v.projects} 📁</span>
              </div>
              <div className="text-xs text-slate-500">
                👥 {new Intl.NumberFormat("en-US").format(v.beneficiaries)} ·{" "}
                {money(v.budget)}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={t("newProject")}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Code">
            <input
              className={inputCls}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="P-0xx"
            />
          </Field>
          <Field label={t("name")}>
            <input
              className={inputCls}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Name (EN)">
            <input
              className={inputCls}
              value={form.name_en}
              onChange={(e) => setForm({ ...form, name_en: e.target.value })}
            />
          </Field>
          <Field label={t("sector")}>
            <select
              className={inputCls}
              value={form.sector}
              onChange={(e) =>
                setForm({ ...form, sector: e.target.value as Sector })
              }
            >
              {SECTORS.map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("sdg")}>
            <input
              type="number"
              min={1}
              max={17}
              className={inputCls}
              value={form.sdg_goal}
              onChange={(e) => setForm({ ...form, sdg_goal: +e.target.value })}
            />
          </Field>
          <Field label={t("budget")}>
            <input
              type="number"
              className={inputCls}
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: +e.target.value })}
            />
          </Field>
          <Field label={t("beneficiaries")}>
            <input
              type="number"
              className={inputCls}
              value={form.beneficiaries}
              onChange={(e) =>
                setForm({ ...form, beneficiaries: +e.target.value })
              }
            />
          </Field>
          <Field label={t("status")}>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as never })
              }
            >
              <option value="planned">{t("planned")}</option>
              <option value="active">{t("active")}</option>
            </select>
          </Field>
        </div>
        <Field label={t("description")}>
          <textarea
            rows={3}
            className={`${inputCls} mt-1`}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <div className="mt-4 flex justify-end">
          <button className={btn} onClick={submit}>
            {t("save")}
          </button>
        </div>
      </Modal>

      <Modal
        open={!!metricFor}
        onClose={() => setMetricFor(null)}
        title={metricFor ? `${t("addMetric")} — ${metricFor.name}` : ""}
      >
        {metricFor && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Field label={t("name")}>
                  <input
                    className={inputCls}
                    value={metricForm.name}
                    onChange={(e) =>
                      setMetricForm({ ...metricForm, name: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label={t("value")}>
                <input
                  type="number"
                  className={inputCls}
                  value={metricForm.value || ""}
                  onChange={(e) =>
                    setMetricForm({ ...metricForm, value: +e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label={t("unitLabel")}>
              <input
                className={inputCls}
                value={metricForm.unit}
                onChange={(e) =>
                  setMetricForm({ ...metricForm, unit: e.target.value })
                }
                placeholder="طن / بئر / زيارة"
              />
            </Field>
            <div className="flex justify-end">
              <button
                className={btn}
                disabled={!metricForm.name}
                onClick={addMetric}
              >
                {t("save")}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
