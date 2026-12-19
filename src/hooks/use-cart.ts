import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { toast } from "sonner";

export interface CartItem {
  id: string; // Unique cart item id (e.g. productId-size-color)
  productId?: string; // The actual product ID
  name: string;
  price: number;
  image: string;
  quantity: number;
  size?: string;
  color?: string;
}

interface CartStore {
  items: CartItem[];
  addItem: (data: Omit<CartItem, "id"> & { id?: string }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (data) => {
        const currentItems = get().items;
        // Generate a unique ID based on product ID, size, and color
        const cartItemId = data.id || `${data.productId}-${data.size || "nosize"}-${data.color || "nocolor"}`;
        
        const existingItem = currentItems.find((item) => item.id === cartItemId);

        if (existingItem) {
          return toast.info("Item already in cart");
        }

        const newItem: CartItem = {
          ...data,
          id: cartItemId,
          productId: data.productId || data.id || cartItemId,
        } as CartItem;

        set({ items: [...get().items, newItem] });
        toast.success("Item added to cart");
      },
      removeItem: (id: string) => {
        set({ items: [...get().items.filter((item) => item.id !== id)] });
        toast.success("Item removed from cart");
      },
      updateQuantity: (id: string, quantity: number) => {
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, quantity } : item
          ),
        });
      },
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "cart-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

