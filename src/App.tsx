import React, { useMemo, useState } from "react";
import { categories, dishes, allowedUsersMock } from "../../backend/mockData";
import type { CartItem, Dish, Order } from "./types";

type TabId = "menu" | "cart" | "currentOrder" | "admin";

const getQueryUser = (): string | null => {
  const params = new URLSearchParams(window.location.search);
  const userFromQuery = params.get("user");
  return userFromQuery;
};

const getCurrentUser = (): string => {
  return getQueryUser() ?? (import.meta.env.VITE_CURRENT_USER as string) ?? "guest";
};

const getAdminUser = (): string | null => {
  return (import.meta.env.VITE_ADMIN_USER as string) ?? null;
};

const createInitialOrder = (): Order | null => null;

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>("menu");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(createInitialOrder);
  const [allowedUsers, setAllowedUsers] = useState<string[]>(allowedUsersMock);

  const currentUser = useMemo(getCurrentUser, []);
  const adminUser = useMemo(getAdminUser, []);

  const isAllowed = allowedUsers.includes(currentUser);
  const isAdmin = adminUser != null && currentUser === adminUser;

  const handleAddToCart = (dish: Dish) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.dish.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dish.id === dish.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const handleChangeQuantity = (dishId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.dish.id === dishId
            ? { ...item, quantity: Math.max(1, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveFromCart = (dishId: string) => {
    setCart((prev) => prev.filter((item) => item.dish.id !== dishId));
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    const now = new Date().toISOString();
    const newOrder: Order = {
      id: `order-${now}`,
      items: cart,
      createdAt: now,
      status: "placed"
    };
    setCurrentOrder(newOrder);
    setCart([]);
    setActiveTab("currentOrder");
  };

  const handleRemoveItemFromOrder = (dishId: string) => {
    setCurrentOrder((prev) => {
      if (!prev) return prev;
      const newItems = prev.items.filter((item) => item.dish.id !== dishId);
      if (newItems.length === 0) {
        return null;
      }
      return { ...prev, items: newItems };
    });
  };

  const handleClearOrder = () => {
    setCurrentOrder(null);
  };

  const handleAdminAddUser = (userId: string) => {
    if (!userId.trim()) return;
    setAllowedUsers((prev) =>
      prev.includes(userId.trim()) ? prev : [...prev, userId.trim()]
    );
  };

  const totalCartPrice = cart.reduce(
    (sum, item) => sum + item.dish.price * item.quantity,
    0
  );

  const totalOrderPrice =
    currentOrder?.items.reduce(
      (sum, item) => sum + item.dish.price * item.quantity,
      0
    ) ?? 0;

  if (!isAllowed) {
    return (
      <div className="app app--blocked">
        <header className="app-header">
          <h1 className="app-title">Лимончелло</h1>
        </header>
        <main className="app-main app-main--centered">
          <div className="card">
            <h2 className="card-title">Доступ ограничен</h2>
            <p className="card-text">
              У вас нет доступа к этому приложению. Обратитесь к администратору.
            </p>
            <p className="card-subtext">
              Текущий пользователь: <strong>{currentUser}</strong>
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1 className="app-title">Лимончелло</h1>
          <p className="app-subtitle">Онлайн-меню</p>
        </div>
        <div className="user-badge">
          <span className="user-name">{currentUser}</span>
          {isAdmin && <span className="user-role">Админ</span>}
        </div>
      </header>

      <main className="app-main">
        {activeTab === "menu" && (
          <MenuView dishes={dishes} onAddToCart={handleAddToCart} />
        )}
        {activeTab === "cart" && (
          <CartView
            items={cart}
            total={totalCartPrice}
            onChangeQuantity={handleChangeQuantity}
            onRemove={handleRemoveFromCart}
            onPlaceOrder={handlePlaceOrder}
          />
        )}
        {activeTab === "currentOrder" && (
          <CurrentOrderView
            order={currentOrder}
            total={totalOrderPrice}
            onRemoveItem={handleRemoveItemFromOrder}
            onClear={handleClearOrder}
          />
        )}
        {activeTab === "admin" && (
          <AdminView
            isAdmin={isAdmin}
            allowedUsers={allowedUsers}
            onAddUser={handleAdminAddUser}
            adminUser={adminUser}
          />
        )}
      </main>

      <nav className="bottom-nav">
        <button
          className={`bottom-nav-btn ${
            activeTab === "menu" ? "bottom-nav-btn--active" : ""
          }`}
          onClick={() => setActiveTab("menu")}
        >
          Меню
        </button>
        <button
          className={`bottom-nav-btn ${
            activeTab === "cart" ? "bottom-nav-btn--active" : ""
          }`}
          onClick={() => setActiveTab("cart")}
        >
          Корзина
          {cart.length > 0 && (
            <span className="badge">{cart.length}</span>
          )}
        </button>
        <button
          className={`bottom-nav-btn ${
            activeTab === "currentOrder" ? "bottom-nav-btn--active" : ""
          }`}
          onClick={() => setActiveTab("currentOrder")}
        >
          Заказ
        </button>
        <button
          className={`bottom-nav-btn ${
            activeTab === "admin" ? "bottom-nav-btn--active" : ""
          }`}
          onClick={() => setActiveTab("admin")}
        >
          Админ
        </button>
      </nav>
    </div>
  );
};

interface MenuViewProps {
  dishes: Dish[];
  onAddToCart: (dish: Dish) => void;
}

const MenuView: React.FC<MenuViewProps> = ({ dishes, onAddToCart }) => {
  return (
    <div className="view">
      {categories.map((cat) => {
        const catDishes = dishes.filter((d) => d.categoryId === cat.id);
        if (catDishes.length === 0) return null;
        return (
          <section key={cat.id} className="section">
            <h2 className="section-title">{cat.name}</h2>
            <div className="cards-list">
              {catDishes.map((dish) => (
                <article key={dish.id} className="card card--dish">
                  <div className="card-dish-main">
                    <h3 className="card-title">{dish.name}</h3>
                    <p className="card-text">{dish.description}</p>
                  </div>
                  <div className="card-dish-footer">
                    <span className="price">{dish.price} ₽</span>
                    <button
                      className="btn btn-primary"
                      onClick={() => onAddToCart(dish)}
                    >
                      В корзину
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};

interface CartViewProps {
  items: CartItem[];
  total: number;
  onChangeQuantity: (dishId: string, delta: number) => void;
  onRemove: (dishId: string) => void;
  onPlaceOrder: () => void;
}

const CartView: React.FC<CartViewProps> = ({
  items,
  total,
  onChangeQuantity,
  onRemove,
  onPlaceOrder
}) => {
  if (items.length === 0) {
    return (
      <div className="view view--empty">
        <p>Корзина пуста. Добавьте блюда из меню.</p>
      </div>
    );
  }

  return (
    <div className="view">
      <section className="section">
        <h2 className="section-title">Корзина</h2>
        <div className="cards-list">
          {items.map((item) => (
            <article key={item.dish.id} className="card card--cart">
              <div className="card-cart-main">
                <h3 className="card-title">{item.dish.name}</h3>
                <p className="card-subtext">
                  {item.dish.price} ₽ × {item.quantity}
                </p>
              </div>
              <div className="card-cart-controls">
                <div className="quantity-control">
                  <button
                    className="icon-btn"
                    onClick={() => onChangeQuantity(item.dish.id, -1)}
                  >
                    −
                  </button>
                  <span className="quantity-value">{item.quantity}</span>
                  <button
                    className="icon-btn"
                    onClick={() => onChangeQuantity(item.dish.id, 1)}
                  >
                    +
                  </button>
                </div>
                <button
                  className="btn btn-ghost"
                  onClick={() => onRemove(item.dish.id)}
                >
                  Удалить
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="section section--sticky-footer">
        <div className="total-row">
          <span>Итого:</span>
          <span className="total-value">{total} ₽</span>
        </div>
        <button className="btn btn-primary btn-block" onClick={onPlaceOrder}>
          Разместить заказ
        </button>
      </section>
    </div>
  );
};

interface CurrentOrderViewProps {
  order: Order | null;
  total: number;
  onRemoveItem: (dishId: string) => void;
  onClear: () => void;
}

const CurrentOrderView: React.FC<CurrentOrderViewProps> = ({
  order,
  total,
  onRemoveItem,
  onClear
}) => {
  if (!order || order.items.length === 0) {
    return (
      <div className="view view--empty">
        <p>Текущих заказов нет.</p>
      </div>
    );
  }

  return (
    <div className="view">
      <section className="section">
        <h2 className="section-title">Текущий заказ</h2>
        <p className="section-subtitle">
          Создан: {new Date(order.createdAt).toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit"
          })}
        </p>
        <div className="cards-list">
          {order.items.map((item) => (
            <article key={item.dish.id} className="card card--order">
              <div className="card-order-main">
                <h3 className="card-title">{item.dish.name}</h3>
                <p className="card-subtext">
                  {item.dish.price} ₽ × {item.quantity}
                </p>
              </div>
              <button
                className="btn btn-ghost"
                onClick={() => onRemoveItem(item.dish.id)}
              >
                Удалить
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="section section--sticky-footer">
        <div className="total-row">
          <span>Итого:</span>
          <span className="total-value">{total} ₽</span>
        </div>
        <button className="btn btn-secondary btn-block" onClick={onClear}>
          Удалить заказ
        </button>
      </section>
    </div>
  );
};

interface AdminViewProps {
  isAdmin: boolean;
  allowedUsers: string[];
  onAddUser: (userId: string) => void;
  adminUser: string | null;
}

const AdminView: React.FC<AdminViewProps> = ({
  isAdmin,
  allowedUsers,
  onAddUser,
  adminUser
}) => {
  const [newUser, setNewUser] = useState("");

  if (!isAdmin) {
    return (
      <div className="view view--empty">
        <p>Админ-панель доступна только администратору.</p>
        {adminUser && (
          <p className="card-subtext">
            Админ: <strong>{adminUser}</strong>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="view">
      <section className="section">
        <h2 className="section-title">Админка</h2>
        <p className="section-subtitle">
          Управление доступом пользователей Telegram.
        </p>
        <div className="card card--admin-form">
          <label className="field-label" htmlFor="new-user">
            ID или username Telegram:
          </label>
          <div className="field-row">
            <input
              id="new-user"
              className="input"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              placeholder="@username или 123456789"
            />
            <button
              className="btn btn-primary"
              onClick={() => {
                onAddUser(newUser);
                setNewUser("");
              }}
            >
              Добавить
            </button>
          </div>
        </div>
      </section>
      <section className="section">
        <h3 className="section-title">Разрешённые пользователи</h3>
        <ul className="list">
          {allowedUsers.map((u) => (
            <li key={u} className="list-item">
              {u}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};


