import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { readCartStorage, writeCartStorage } from "../services/api";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCartStorage());

  useEffect(() => {
    writeCartStorage(items);
  }, [items]);

  const addToCart = (product, quantity = 1) => {
    const nextQuantity = Math.max(1, Number(quantity) || 1);
    setItems((previousItems) => {
      const existing = previousItems.find((item) => item.productId === product.id);
      if (existing) {
        return previousItems.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + nextQuantity }
            : item,
        );
      }

      return [
        ...previousItems,
        {
          productId: product.id,
          productName: product.name,
          imageUrl: product.imageUrl || "",
          price: product.price,
          quantity: nextQuantity,
          stock: product.stock,
        },
      ];
    });
  };

  const updateQuantity = (productId, quantity) => {
    const nextQuantity = Math.max(1, Number(quantity) || 1);
    setItems((previousItems) =>
      previousItems.map((item) =>
        item.productId === productId ? { ...item, quantity: nextQuantity } : item,
      ),
    );
  };

  const removeFromCart = (productId) => {
    setItems((previousItems) =>
      previousItems.filter((item) => item.productId !== productId),
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items],
  );

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      totalAmount,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    }),
    [items, totalAmount, totalQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
