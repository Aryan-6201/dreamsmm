"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Category = {
  id: number;
  name: string;
  platform: string;
  icon: string;
  iconStyle: string;
  glowEnabled: boolean;
  glowIntensity: number;
  badge: string | null;
  description: string | null;
  enabled: boolean;
  sortOrder: number;
};

type CategoryService = {
  id: number;
  category: string | null;
  platform: string;
  enabled: boolean;
};

type CategoryForm = {
  name: string;
  platform: string;
  icon: string;
  iconStyle: string;
  glowEnabled: boolean;
  glowIntensity: number;
  badge: string;
  description: string;
  enabled: boolean;
  sortOrder: number;
};

const emptyForm: CategoryForm = {
  name: "",
  platform: "Instagram",
  icon: "Sparkles",
  iconStyle: "outline",
  glowEnabled: true,
  glowIntensity: 50,
  badge: "",
  description: "",
  enabled: true,
  sortOrder: 0,
};

const icons = [
  "Sparkles",
  "Heart",
  "Users",
  "UserPlus",
  "Eye",
  "MessageCircle",
  "Share2",
  "Bookmark",
  "Play",
  "Send",
];

const platforms = [
  "Instagram",
  "YouTube",
  "TikTok",
  "Facebook",
  "Telegram",
  "Twitter",
  "Spotify",
  "LinkedIn",
  "Reddit",
  "Other",
];

const panel =
  "rounded-2xl border border-white/[0.08] bg-[#0b1922]/90 shadow-[0_18px_60px_rgba(0,0,0,0.22)]";
const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition duration-200 disabled:pointer-events-none disabled:opacity-50";

// Normalize visually equivalent category names (for example NEW and ᴺᴱᵂ).
// NFKD converts compatibility Unicode characters to their base characters.
function normalizeCategoryKey(value: string | null | undefined): string {
  return (value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<CategoryService[]>([]);
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [draggedCategoryId, setDraggedCategoryId] = useState<number | null>(null);
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderDirty, setOrderDirty] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "disabled">("all");

  const showMessage = (text: string, type: "success" | "error" = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);

      const [categoryResponse, serviceResponse] = await Promise.all([
        fetch("/api/admin/categories", { cache: "no-store" }),
        fetch("/api/admin/services", { cache: "no-store" }),
      ]);

      const categoryData = await categoryResponse.json();

      if (!categoryResponse.ok) {
        throw new Error(categoryData.error || "Unable to load categories.");
      }

      const serviceData = serviceResponse.ok
        ? await serviceResponse.json()
        : { services: [] };

      const list: Category[] = Array.isArray(categoryData.categories)
        ? [...categoryData.categories].sort(
            (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
          )
        : [];

      setCategories(list);
      setServices(
        Array.isArray(serviceData.services) ? serviceData.services : []
      );
      setOrderDirty(false);

      if (!serviceResponse.ok) {
        showMessage("Categories loaded, but service counts could not be refreshed.", "error");
      }
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Unable to load categories.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const activeCount = useMemo(
    () => categories.filter((category) => category.enabled).length,
    [categories]
  );

  const serviceCounts = useMemo(() => {
    const counts = new Map<string, { total: number; enabled: number }>();

    services.forEach((service) => {
      const categoryName =
        service.category?.trim() || service.platform?.trim() || "Other";
      const key = normalizeCategoryKey(categoryName);
      if (!key) return;
      const current = counts.get(key) || { total: 0, enabled: 0 };

      current.total += 1;
      if (service.enabled) current.enabled += 1;

      counts.set(key, current);
    });

    return counts;
  }, [services]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.platform.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && category.enabled) ||
        (statusFilter === "disabled" && !category.enabled);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  function resetForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
  }

  function editCategory(category: Category) {
    setEditingId(category.id);
    setForm({
      name: category.name,
      platform: category.platform,
      icon: category.icon,
      iconStyle: category.iconStyle,
      glowEnabled: category.glowEnabled,
      glowIntensity: category.glowIntensity,
      badge: category.badge || "",
      description: category.description || "",
      enabled: category.enabled,
      sortOrder: category.sortOrder,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim()) {
      showMessage("Category name is required.", "error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/categories", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingId
            ? { id: editingId, ...form, name: form.name.trim() }
            : { ...form, name: form.name.trim() }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save category.");
      }

      showMessage(editingId ? "Category updated successfully." : "Category created successfully.");
      resetForm();
      await loadCategories();
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Unable to save category.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: Category) {
    try {
      const response = await fetch("/api/admin/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: category.id,
          enabled: !category.enabled,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update category.");
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? { ...item, enabled: !item.enabled } : item
        )
      );
      showMessage(
        `${category.name} ${category.enabled ? "disabled" : "enabled"}.`
      );
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Unable to update category.",
        "error"
      );
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Delete "${category.name}"? This will only delete the category record.`
    );
    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/admin/categories?id=${category.id}`,
        { method: "DELETE" }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete category.");
      }

      setCategories((current) =>
        current.filter((item) => item.id !== category.id)
      );
      setOrderDirty(true);
      showMessage(`Category "${category.name}" deleted.`);
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Unable to delete category.",
        "error"
      );
    }
  }

  function reorderCategories(sourceId: number, targetId: number) {
    if (sourceId === targetId) return;

    setCategories((current) => {
      const fromIndex = current.findIndex((item) => item.id === sourceId);
      const toIndex = current.findIndex((item) => item.id === targetId);

      if (fromIndex < 0 || toIndex < 0) return current;

      const next = [...current];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });

    setOrderDirty(true);
  }

  function handleCategoryDragStart(
    categoryId: number,
    event: React.DragEvent<HTMLDivElement>
  ) {
    setDraggedCategoryId(categoryId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(categoryId));
  }

  function handleCategoryDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  function handleCategoryDrop(
    targetCategoryId: number,
    event: React.DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
    const sourceId =
      draggedCategoryId ?? Number(event.dataTransfer.getData("text/plain"));

    if (sourceId && Number.isFinite(sourceId)) {
      reorderCategories(sourceId, targetCategoryId);
    }

    setDraggedCategoryId(null);
  }

  function moveCategory(categoryId: number, direction: -1 | 1) {
    setCategories((current) => {
      const index = current.findIndex((item) => item.id === categoryId);
      const targetIndex = index + direction;

      if (index < 0 || targetIndex < 0 || targetIndex >= current.length) {
        return current;
      }

      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });

    setOrderDirty(true);
  }

  async function saveCategoryOrder() {
    if (!orderDirty || orderSaving) return;

    setOrderSaving(true);
    setMessage("");

    try {
      // Save one at a time to avoid racing multiple updates against the API.
      for (let index = 0; index < categories.length; index++) {
        const category = categories[index];
        const response = await fetch("/api/admin/categories", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: category.id, sortOrder: index }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error || `Unable to save order for "${category.name}".`
          );
        }
      }

      setCategories((current) =>
        current.map((category, index) => ({ ...category, sortOrder: index }))
      );
      setOrderDirty(false);
      showMessage("Category order saved successfully.");
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Unable to save category order.",
        "error"
      );
      await loadCategories();
    } finally {
      setOrderSaving(false);
      setDraggedCategoryId(null);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#071018] text-white">
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-cyan-600/10 blur-3xl" />
        <div className="absolute -left-40 top-[35%] h-96 w-96 rounded-full bg-sky-600/[0.07] blur-3xl" />
      </div>

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#08141d]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/20 to-sky-500/10 text-lg font-black text-cyan-300 shadow-lg shadow-cyan-950/30">
              D
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight">
                Dream<span className="text-cyan-400">SMM</span>
              </h1>
              <p className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-gray-500">
                Admin workspace
              </p>
            </div>
          </div>

          <a
            href="/admin"
            className={`${buttonBase} border border-white/10 bg-white/[0.04] text-gray-300 hover:border-cyan-400/30 hover:bg-cyan-500/10 hover:text-white`}
          >
            <span aria-hidden="true">←</span>
            <span className="hidden sm:inline">Back to Admin</span>
            <span className="sm:hidden">Admin</span>
          </a>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9">
        <section className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-500/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.17em] text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
              Control center
            </div>
            <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
              Category <span className="text-cyan-400">Management</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
              Create, organize and control the categories customers see in your
              order panel.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
            <div className={`${panel} p-4`}>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">
                Total categories
              </p>
              <p className="mt-2 text-2xl font-black">{categories.length}</p>
            </div>
            <div className={`${panel} p-4`}>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-500">
                Active
              </p>
              <p className="mt-2 text-2xl font-black text-emerald-400">
                {activeCount}
              </p>
            </div>
          </div>
        </section>

        {message && (
          <div
            role="status"
            className={`mb-6 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              messageType === "error"
                ? "border-rose-400/20 bg-rose-500/[0.08] text-rose-200"
                : "border-cyan-400/20 bg-cyan-500/[0.08] text-cyan-200"
            }`}
          >
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              className="shrink-0 text-current/70 hover:text-current"
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}

        <section className={`${panel} mb-7 overflow-hidden`}>
          <div className="border-b border-white/[0.07] px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                  Category setup
                </p>
                <h3 className="mt-1 text-lg font-bold">
                  {editingId ? "Edit category" : "Create a category"}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Configure appearance, visibility and customer-facing details.
                </p>
              </div>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className={`${buttonBase} border border-white/10 text-gray-300 hover:bg-white/[0.06]`}
                >
                  Cancel editing
                </button>
              )}
            </div>
          </div>

          <form onSubmit={saveCategory} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
            <Field label="Category name">
              <input
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Instagram Followers"
                className="admin-input"
                maxLength={80}
                required
              />
            </Field>

            <Field label="Platform">
              <select
                value={form.platform}
                onChange={(event) =>
                  setForm({ ...form, platform: event.target.value })
                }
                className="admin-input"
              >
                {platforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Icon">
              <select
                value={form.icon}
                onChange={(event) =>
                  setForm({ ...form, icon: event.target.value })
                }
                className="admin-input"
              >
                {icons.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Icon style">
              <select
                value={form.iconStyle}
                onChange={(event) =>
                  setForm({ ...form, iconStyle: event.target.value })
                }
                className="admin-input"
              >
                <option value="outline">Outline</option>
                <option value="solid">Solid</option>
              </select>
            </Field>

            <Field label="Badge (optional)">
              <input
                value={form.badge}
                onChange={(event) =>
                  setForm({ ...form, badge: event.target.value })
                }
                placeholder="HOT / NEW / POPULAR"
                className="admin-input"
                maxLength={24}
              />
            </Field>

            <Field label="Initial sort order">
              <input
                type="number"
                value={form.sortOrder}
                onChange={(event) =>
                  setForm({ ...form, sortOrder: Number(event.target.value) })
                }
                className="admin-input"
              />
            </Field>

            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="Description">
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  rows={3}
                  placeholder="Short description for this category..."
                  className="admin-input resize-y"
                  maxLength={240}
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:col-span-2 lg:col-span-3 lg:grid-cols-3">
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span>
                    <span className="block text-sm font-semibold">Glow effect</span>
                    <span className="mt-1 block text-xs text-gray-500">
                      Enable the category icon glow.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.glowEnabled}
                    onChange={(event) =>
                      setForm({ ...form, glowEnabled: event.target.checked })
                    }
                    className="h-5 w-5 accent-cyan-500"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                <label className="block">
                  <span className="flex items-center justify-between gap-3 text-sm font-semibold">
                    Glow intensity
                    <span className="text-cyan-300">{form.glowIntensity}%</span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={form.glowIntensity}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        glowIntensity: Number(event.target.value),
                      })
                    }
                    className="mt-4 w-full accent-cyan-500"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span>
                    <span className="block text-sm font-semibold">Customer visibility</span>
                    <span className="mt-1 block text-xs text-gray-500">
                      Show this category to customers.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={form.enabled}
                    onChange={(event) =>
                      setForm({ ...form, enabled: event.target.checked })
                    }
                    className="h-5 w-5 accent-cyan-500"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-1 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between lg:col-span-3">
              <p className="text-xs text-gray-500">
                Changes are applied when you save the category.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-sky-600 px-6 text-sm font-bold text-white shadow-lg shadow-cyan-950/40 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Update category" : "Create category"}
              </button>
            </div>
          </form>
        </section>

        <section>
          <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                Manage display
              </p>
              <h3 className="mt-1 text-xl font-bold">Your categories</h3>
              <p className="mt-1 text-xs text-gray-500">
                Drag a card or use the arrow controls to arrange the order.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                className="admin-input min-w-0 sm:w-56"
                aria-label="Search categories"
              />
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as typeof statusFilter)
                }
                className="admin-input sm:w-36"
                aria-label="Filter category status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active only</option>
                <option value="disabled">Disabled only</option>
              </select>
              <button
                type="button"
                onClick={() => void loadCategories()}
                disabled={loading || orderSaving}
                className={`${buttonBase} border border-white/10 bg-white/[0.04] text-gray-300 hover:bg-white/[0.08]`}
              >
                ↻ Refresh
              </button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/15 bg-cyan-500/[0.06] px-4 py-3">
            <div className="flex items-center gap-2 text-xs">
              <span className={`h-2 w-2 rounded-full ${orderDirty ? "bg-amber-400" : "bg-emerald-400"}`} />
              <span className="text-gray-300">
                {orderDirty ? "Unsaved order changes" : "Order is up to date"}
              </span>
              <span className="text-gray-600">·</span>
              <span className="text-gray-500">
                {filteredCategories.length} shown / {categories.length} total
              </span>
            </div>
            <button
              type="button"
              onClick={() => void saveCategoryOrder()}
              disabled={!orderDirty || orderSaving || loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-600 to-sky-600 px-4 text-xs font-bold text-white shadow-md shadow-cyan-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {orderSaving ? "Saving order..." : "Save order"}
            </button>
          </div>

          {loading ? (
            <div className={`${panel} flex min-h-40 items-center justify-center gap-3 p-8 text-sm text-gray-400`}>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400" />
              Loading categories...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className={`${panel} p-10 text-center`}>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-xl text-cyan-300">
                ✦
              </div>
              <p className="mt-4 font-semibold">
                {categories.length === 0 ? "No categories yet" : "No matching categories"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {categories.length === 0
                  ? "Create your first category using the form above."
                  : "Try a different search or status filter."}
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredCategories.map((category) => {
                const fullIndex = categories.findIndex((item) => item.id === category.id);
                const serviceStats =
                  serviceCounts.get(normalizeCategoryKey(category.name)) || {
                    total: 0,
                    enabled: 0,
                  };
                return (
                  <div
                    key={category.id}
                    draggable
                    onDragStart={(event) =>
                      handleCategoryDragStart(category.id, event)
                    }
                    onDragOver={handleCategoryDragOver}
                    onDrop={(event) => handleCategoryDrop(category.id, event)}
                    onDragEnd={() => setDraggedCategoryId(null)}
                    className={`group rounded-2xl border bg-[#0b1922]/90 p-4 transition duration-200 sm:p-5 ${
                      draggedCategoryId === category.id
                        ? "scale-[0.99] border-cyan-400/60 opacity-50"
                        : "border-white/[0.07] hover:border-cyan-400/30 hover:bg-[#10232d]"
                    }`}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        <div className="flex shrink-0 flex-col items-center gap-1 text-gray-500">
                          <span className="cursor-grab select-none text-lg leading-none active:cursor-grabbing" aria-hidden="true">
                            ⠿
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wider">
                            {fullIndex + 1}
                          </span>
                        </div>

                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-cyan-500/20 to-sky-500/10 text-sm font-black text-cyan-200 ${
                            category.glowEnabled
                              ? "shadow-[0_0_24px_rgba(6,182,212,0.18)]"
                              : ""
                          }`}
                        >
                          {category.icon.slice(0, 2).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="truncate text-sm font-bold text-white sm:text-base">
                              {category.name}
                            </h4>
                            {category.badge && (
                              <span className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-cyan-300">
                                {category.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {category.platform} <span className="px-1 text-gray-700">/</span>{" "}
                            {category.icon} <span className="px-1 text-gray-700">/</span>{" "}
                            Sort {category.sortOrder}
                          </p>
                          {category.description && (
                            <p className="mt-1 line-clamp-1 text-xs text-gray-600">
                              {category.description}
                            </p>
                          )}

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                            <span className="rounded-full border border-cyan-400/15 bg-cyan-500/[0.07] px-2.5 py-1 text-cyan-200">
                              {serviceStats.total} total service{serviceStats.total === 1 ? "" : "s"}
                            </span>
                            <span className="rounded-full border border-emerald-400/15 bg-emerald-500/[0.07] px-2.5 py-1 text-emerald-300">
                              {serviceStats.enabled} enabled
                            </span>
                            <span className="rounded-full border border-amber-400/15 bg-amber-500/[0.07] px-2.5 py-1 text-amber-300">
                              {serviceStats.total - serviceStats.enabled} disabled
                            </span>
                            {serviceStats.total === 0 && (
                              <span className="text-rose-300">No services linked</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <span
                          className={`mr-auto rounded-full px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider sm:mr-1 ${
                            category.enabled
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "bg-rose-500/10 text-rose-300"
                          }`}
                        >
                          {category.enabled ? "● Active" : "● Disabled"}
                        </span>

                        <div className="flex items-center rounded-lg border border-white/[0.08] bg-black/20 p-1">
                          <button
                            type="button"
                            onClick={() => moveCategory(category.id, -1)}
                            disabled={fullIndex === 0 || orderSaving}
                            className="h-8 w-9 rounded-md text-sm text-gray-300 transition hover:bg-cyan-500/15 hover:text-white disabled:opacity-25"
                            aria-label={`Move ${category.name} up`}
                            title="Move up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => moveCategory(category.id, 1)}
                            disabled={fullIndex === categories.length - 1 || orderSaving}
                            className="h-8 w-9 rounded-md text-sm text-gray-300 transition hover:bg-cyan-500/15 hover:text-white disabled:opacity-25"
                            aria-label={`Move ${category.name} down`}
                            title="Move down"
                          >
                            ↓
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void toggleCategory(category)}
                          className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${
                            category.enabled
                              ? "bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                          }`}
                        >
                          {category.enabled ? "Disable" : "Enable"}
                        </button>

                        <button
                          type="button"
                          onClick={() => editCategory(category)}
                          className="rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-gray-300 transition hover:border-cyan-400/30 hover:bg-cyan-500/10 hover:text-white"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => void deleteCategory(category)}
                          className="rounded-lg border border-rose-400/10 bg-rose-500/[0.06] px-3 py-2 text-[11px] font-bold text-rose-300 transition hover:border-rose-400/30 hover:bg-rose-500/15"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <style jsx global>{`
        .admin-input {
          width: 100%;
          min-height: 44px;
          border-radius: 0.8rem;
          border: 1px solid rgba(255, 255, 255, 0.09);
          background: rgba(255, 255, 255, 0.035);
          padding: 0.7rem 0.85rem;
          font-size: 0.875rem;
          color: #e6fbff;
          outline: none;
          transition: border-color 160ms ease, box-shadow 160ms ease,
            background 160ms ease;
        }

        .admin-input:hover {
          border-color: rgba(34, 211, 238, 0.2);
        }

        .admin-input:focus {
          border-color: rgba(34, 211, 238, 0.65);
          background: rgba(6, 182, 212, 0.055);
          box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.1);
        }

        .admin-input::placeholder {
          color: rgb(105, 132, 145);
        }

        .admin-input option {
          background: #10232d;
          color: #e6fbff;
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-input {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-xs font-semibold text-gray-400">
        {label}
      </span>
      {children}
    </label>
  );
}