# BaseNotificationCenter

## Prop

This component does not accept external props. All state is managed internally (notifications, open/close, filter).

## Subcomponents

BaseNotificationCenter
- **UiButton**: Used for opening the panel, marking notifications as read, and clearing notifications.
- **UiBadge**: Displays the unread notification count.
- **UiCardHeader**: Header for the notification panel.
- **UiAlert**: Shows "No notifications" message when the list is empty.

## Events

No custom events are emitted. All actions are handled internally via methods:
- `togglePanel()`: Opens/closes the notification panel.
- `markAllRead()`: Marks all notifications as read.
- `clearAll()`: Clears all notifications.
- `markRead(n)`: Marks a single notification as read.
- `remove(n)`: Removes a single notification.

## Usage Example

```vue
<BaseNotificationCenter />
```

This component is auto-imported and can be used directly in any template.