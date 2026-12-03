import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import toast from "react-hot-toast";
import adminApi from "./adminApi";

export default function AdminCrud({
  title,
  endpoint,
  fields,
  columns,
  readOnly = false,
  allowCreate = true,
  allowEdit = true,
}) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});

  const loadItems = async () => {
    setLoading(true);

    try {
      const { data } = await adminApi.get(endpoint);
      setItems(data);
    } catch (error) {
      toast.error("Unable to load records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [endpoint]);

  const openForm = (item = null) => {
    setEditing(item);

    setForm(
      Object.fromEntries(
        fields.map((field) => [
          field.name,
          item?.[field.name] ??
            (field.type === "checkbox" ? false : ""),
        ])
      )
    );

    setModal(true);
  };

  const saveItem = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = { ...form };

      fields.forEach((field) => {
        if (field.type === "array") {
          payload[field.name] = Array.isArray(
            payload[field.name]
          )
            ? payload[field.name]
            : payload[field.name]
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean);
        }
      });

      if (editing) {
        await adminApi.put(
          `${endpoint}/${editing._id}`,
          payload
        );
      } else {
        await adminApi.post(endpoint, payload);
      }

      toast.success("Record saved successfully");

      setModal(false);
      await loadItems();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Save failed"
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm("Delete this record permanently?")) {
      return;
    }

    try {
      await adminApi.delete(`${endpoint}/${id}`);

      toast.success("Record deleted");

      await loadItems();
    } catch (error) {
      toast.error("Unable to delete record");
    }
  };

  const filteredItems = items.filter((item) =>
    columns.some((column) =>
      String(item[column.key] ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  return (
    <>
      <div className="mp-page-heading">
        <div>
          <h1>{title}</h1>
          <p>{items.length} records available</p>
        </div>

        {!readOnly && allowCreate && (
          <button
            className="mp-primary"
            onClick={() => openForm()}
          >
            <Plus size={18} />
            Add New
          </button>
        )}
      </div>

      <div className="mp-panel">
        <div className="mp-search">
          <Search size={19} />

          <input
            placeholder="Search records..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="mp-skeleton" />
        ) : (
          <div className="mp-table-wrapper">
            <table className="mp-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>
                      {column.label}
                    </th>
                  ))}

                  {!readOnly && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item, index) => (
                  <motion.tr
                    key={item._id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: Math.min(index * 0.04, 0.4),
                    }}
                  >
                    {columns.map((column) => (
                      <td key={column.key}>
                        {typeof item[column.key] === "boolean"
                          ? item[column.key]
                            ? "Yes"
                            : "No"
                          : String(item[column.key] ?? "—")}
                      </td>
                    ))}

                    {!readOnly && (
                      <td>
                        <div className="mp-actions">
                          {allowEdit && (
                            <button
                              className="mp-edit"
                              aria-label="Edit record"
                              onClick={() => openForm(item)}
                            >
                              <Pencil size={17} />
                            </button>
                          )}

                          <button
                            className="mp-delete"
                            aria-label="Delete record"
                            onClick={() => deleteItem(item._id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    )}
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {!filteredItems.length && (
              <p className="mp-empty">No records found</p>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {modal && (
          <motion.div
            className="mp-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="mp-modal"
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
            >
              <div className="mp-modal-header">
                <h2>
                  {editing ? "Edit Record" : "Add Record"}
                </h2>

                <button
                  className="mp-icon-button"
                  aria-label="Close dialog"
                  onClick={() => setModal(false)}
                >
                  <X />
                </button>
              </div>

              <form onSubmit={saveItem}>
                {fields.map((field) => (
                  <div className="mp-form-field" key={field.name}>
                    <label htmlFor={`field-${field.name}`}>
                      {field.label}
                    </label>

                    {field.type === "textarea" ? (
                      <textarea
                        id={`field-${field.name}`}
                        value={form[field.name]}
                        required={field.required}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            [field.name]: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <input
                        id={`field-${field.name}`}
                        type={
                          field.type === "array"
                            ? "text"
                            : field.type || "text"
                        }
                        value={
                          field.type === "checkbox"
                            ? undefined
                            : form[field.name]
                        }
                        checked={
                          field.type === "checkbox"
                            ? Boolean(form[field.name])
                            : undefined
                        }
                        required={field.required}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            [field.name]:
                              field.type === "checkbox"
                                ? e.target.checked
                                : e.target.value,
                          })
                        }
                      />
                    )}
                  </div>
                ))}

                <button
                  className="mp-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Record"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}