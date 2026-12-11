import React, { useMemo, useState } from "react";
import { Folder, Play, Search, Trash2 } from "lucide-react";
import type { Category, LibraryItem } from "../types";
import { formatBytes, formatRelativeDate } from "../utils/format";

interface LibraryTabProps {
  items: LibraryItem[];
  categories: Category[];
  onPlay: (filePath: string) => void;
  onReveal: (filePath: string) => void;
  onMoveCategory: (itemId: string, targetCategoryId: string) => void;
  onDelete: (itemId: string, deleteFile: boolean) => void;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
  items,
  categories,
  onPlay,
  onReveal,
  onMoveCategory,
  onDelete,
}) => {
  const [filterCat, setFilterCat] = useState<string>("all");
  const [search, setSearch] = useState("");

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const catOk = filterCat === "all" || item.category_id === filterCat;
      const qOk =
        !q ||
        item.filename.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [items, filterCat, search]);

  return (
    <section className="tab-panel" role="tabpanel">
      <div className="library-toolbar">
        <div className="library-filters" role="tablist" aria-label="Filter Kategori">
          <button
            type="button"
            className={`filter-tab${filterCat === "all" ? " is-active" : ""}`}
            onClick={() => setFilterCat("all")}
          >
            Semua <span className="filter-count">{items.length}</span>
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.category_id === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className={`filter-tab${filterCat === cat.id ? " is-active" : ""}`}
                onClick={() => setFilterCat(cat.id)}
              >
                {cat.name} <span className="filter-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="search-field">
          <Search size={14} strokeWidth={1.7} />
          <input
            type="search"
            className="search-input"
            placeholder="Cari file..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="library-list">
        {filteredItems.length === 0 ? (
          <div className="lib-empty">
            {search.trim()
              ? `Tidak ada file yang cocok dengan "${search}".`
              : "Belum ada file di kategori ini."}
          </div>
        ) : (
          filteredItems.map((item) => {
            const cat = categoryMap.get(item.category_id);
            const subParts = [
              cat?.name || item.category_id,
              item.quality,
              formatBytes(item.file_size_bytes),
              formatRelativeDate(item.downloaded_at),
            ];
            if (item.clipped) subParts.push("Clip");
            if (!item.exists_on_disk) subParts.push("File dipindah/hilang");

            return (
              <div key={item.id} className="lib-row">
                <div className="lib-row-left">
                  <span className="fmt-tag">{item.format}</span>
                  <div className="lib-text-col">
                    <span
                      className={`lib-name${!item.exists_on_disk ? " is-missing" : ""}`}
                      title={item.file_path}
                    >
                      {item.filename}.{item.format}
                    </span>
                    <span className="lib-sub">{subParts.join(" · ")}</span>
                  </div>
                </div>

                <div className="lib-actions">
                  <button
                    type="button"
                    className="lib-icon-btn"
                    title="Putar file"
                    aria-label={`Putar ${item.filename}`}
                    onClick={() => onPlay(item.file_path)}
                  >
                    <Play size={14} strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    className="lib-icon-btn"
                    title="Buka di Explorer"
                    aria-label={`Buka ${item.filename} di Explorer`}
                    onClick={() => onReveal(item.file_path)}
                  >
                    <Folder size={14} strokeWidth={1.8} />
                  </button>
                  <select
                    className="move-select"
                    title="Pindah kategori 1-klik"
                    value={item.category_id}
                    onChange={(e) => onMoveCategory(item.id, e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="lib-icon-btn is-danger"
                    title="Hapus dari Library"
                    aria-label={`Hapus ${item.filename}`}
                    onClick={() => onDelete(item.id, false)}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
