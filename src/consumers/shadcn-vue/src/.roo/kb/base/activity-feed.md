# BaseActivityFeed

## Prop

| Name           | Type             | Description                                                                                                                                                                 |
| -------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`        | `ActivityItem[]` | List of activity items to display. If not provided, uses mock data. Each item has: `id`, `user`, `avatar`, `description`, `timestamp`, optional `badge`, optional `action`. |
| `loading`      | `boolean`        | If true, shows loading skeletons and disables refresh.                                                                                                                      |
| `error`        | `string \| null` | Error message to display. If set, shows error alert.                                                                                                                        |
| `emptyMessage` | `string`         | Message shown when there are no activity items. Defaults to "No recent activity to display."                                                                                |

## Subcomponents

None.

## Events

| Name        | Payload        | Description                                                         |
| ----------- | -------------- | ------------------------------------------------------------------- |
| `refresh`   | none           | Emitted when the refresh button is clicked.                         |
| `retry`     | none           | Emitted when the retry button is clicked in error state.            |
| `itemClick` | `ActivityItem` | Emitted when an activity item is clicked or activated via keyboard. |
| `action`    | `ActivityItem` | Emitted when an item's action button is clicked.                    |

## Usage Example

```vue
<BaseActivityFeed
  :items="activityList"
  :loading="isLoading"
  :error="errorMessage"
  emptyMessage="No recent activity found."
  @refresh="fetchActivities"
  @retry="fetchActivities"
  @itemClick="handleItemClick"
  @action="handleAction"
/>
```

