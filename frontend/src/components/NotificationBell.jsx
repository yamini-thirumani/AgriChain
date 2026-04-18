import { useEffect, useMemo, useState } from "react";
import { useSocket } from "../context/SocketContext";

const formatRelativeTime = (date) => {
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} day ago`;
};

const getMessage = (event, payload) => {
  switch (event) {
    case "order:placed":
      return `New order placed for ${payload?.cropName || "a crop"}`;
    case "order:accepted":
      return `Your order has been accepted by ${payload?.farmerName || "farmer"}`;
    case "order:rejected":
      return `Order rejected: ${payload?.reason || "No reason provided"}`;
    case "delivery:assigned":
      return `Delivery assigned to ${payload?.transporterName || "transporter"}`;
    case "delivery:update":
      return `Shipment update: ${payload?.status || "updated"} — ${payload?.note || "No note"}`;
    case "delivery:done":
      return "Delivery completed!";
    default:
      return "New notification";
  }
};

export default function NotificationBell() {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!socket) return;

    const eventNames = [
      "order:placed",
      "order:accepted",
      "order:rejected",
      "delivery:assigned",
      "delivery:update",
      "delivery:done",
    ];

    const handlers = eventNames.map((eventName) => {
      const handler = (payload) => {
        setNotifications((prev) => [
          {
            id: Date.now() + Math.random(),
            message: getMessage(eventName, payload),
            time: new Date(),
            read: false,
          },
          ...prev,
        ]);
      };

      socket.on(eventName, handler);
      return { eventName, handler };
    });

    return () => {
      handlers.forEach(({ eventName, handler }) => socket.off(eventName, handler));
    };
  }, [socket]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const markAllRead = () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })));
  };

  return (
    <div className="relative">
      <button
        type="button"
        className="relative p-2 rounded-full hover:bg-gray-100"
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 0 0-5-5.9V4a1 1 0 1 0-2 0v1.1A6 6 0 0 0 6 11v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100">
            <p className="font-semibold text-sm">Notifications</p>
            <button type="button" className="text-xs text-green-700" onClick={markAllRead}>
              Mark all read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-sm text-gray-500 p-3">No notifications yet</p>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`px-3 py-2 border-b border-gray-50 ${notification.read ? "bg-white" : "bg-green-50"}`}
                >
                  <p className="text-sm text-gray-700">{notification.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatRelativeTime(notification.time)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

