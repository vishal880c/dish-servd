"use client";

// Grocery List Helper for Local Storage persistence

const STORAGE_KEY = "servd_grocery_list";

export const getGroceryList = () => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error(e);
    return [];
  }
};

export const saveGroceryList = (items) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("groceryListUpdated"));
  } catch (e) {
    console.error(e);
  }
};

export const addItemsToGrocery = (newItems) => {
  const current = getGroceryList();
  const updated = [...current];

  newItems.forEach((item) => {
    const exists = updated.some(
      (existing) => existing.name.toLowerCase() === item.name.toLowerCase()
    );
    if (!exists) {
      updated.push({
        id: Date.now() + Math.random().toString(36).substring(2, 7),
        name: item.name,
        quantity: item.quantity || "1",
        category: item.category || "General",
        completed: false,
        addedAt: new Date().toISOString(),
      });
    }
  });

  saveGroceryList(updated);
  return updated;
};

export const toggleGroceryItem = (id) => {
  const current = getGroceryList();
  const updated = current.map((item) =>
    item.id === id ? { ...item, completed: !item.completed } : item
  );
  saveGroceryList(updated);
  return updated;
};

export const removeGroceryItem = (id) => {
  const current = getGroceryList();
  const updated = current.filter((item) => item.id !== id);
  saveGroceryList(updated);
  return updated;
};

export const clearCompletedGroceryItems = () => {
  const current = getGroceryList();
  const updated = current.filter((item) => !item.completed);
  saveGroceryList(updated);
  return updated;
};
