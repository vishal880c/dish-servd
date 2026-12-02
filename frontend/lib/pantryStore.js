"use client";

// Pantry Store Helper for persistent client storage and offline sync
const STORAGE_KEY = "servd_pantry_items";

export const getPantryList = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Error reading pantry store:", e);
    return [];
  }
};

export const savePantryList = (items) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("pantryListUpdated"));
  } catch (e) {
    console.error("Error saving pantry store:", e);
  }
};

export const addItemsToPantryStore = (newItems = []) => {
  const current = getPantryList();
  const updated = [...current];

  newItems.forEach((item) => {
    if (!item?.name) return;
    const exists = updated.some(
      (existing) =>
        (existing.name || "").trim().toLowerCase() ===
        (item.name || "").trim().toLowerCase()
    );
    if (!exists) {
      updated.unshift({
        id: item.id || Date.now() + Math.random().toString(36).substring(2, 7),
        documentId:
          item.documentId ||
          `pantry-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: (item.name || "").trim(),
        quantity: (item.quantity || "1").trim(),
        imageUrl: item.imageUrl || "",
        createdAt: item.createdAt || new Date().toISOString(),
      });
    }
  });

  savePantryList(updated);
  return updated;
};

export const deleteItemFromPantryStore = (idOrDocId) => {
  const current = getPantryList();
  const updated = current.filter(
    (item) => item.documentId !== idOrDocId && item.id !== idOrDocId
  );
  savePantryList(updated);
  return updated;
};

export const updateItemInPantryStore = (idOrDocId, name, quantity) => {
  const current = getPantryList();
  const updated = current.map((item) => {
    if (item.documentId === idOrDocId || item.id === idOrDocId) {
      return {
        ...item,
        name: (name || "").trim(),
        quantity: (quantity || "").trim(),
      };
    }
    return item;
  });
  savePantryList(updated);
  return updated;
};
