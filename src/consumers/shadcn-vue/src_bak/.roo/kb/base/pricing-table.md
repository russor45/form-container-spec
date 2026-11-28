# BasePricingTable

## Prop

| Name         | Type     | Description                                      |
| ------------ | -------- | ------------------------------------------------ |
| `title`      | string   | Table title                                      |
| `description`| string   | Table description                                |
| `plans`      | Array    | List of plans. Each plan object:<br>- `name`: string<br>- `description`: string<br>- `features`: string[]<br>- `priceMonthly`: string \| number<br>- `priceYearly`: string \| number<br>- `ctaLabel?`: string<br>- `ctaLink?`: string<br>- `isPopular?`: boolean |
| `period`     | 'monthly' \| 'yearly' | Selected billing period (v-model)      |
| `disabled`   | boolean  | Disable all CTA buttons                          |

## Subcomponents

None.

## Events

| Name           | Description                                                      |
| -------------- | ---------------------------------------------------------------- |
| `update:period`| Emitted when billing period changes                              |
| `cta(plan)`    | Emitted when a plan's CTA button is clicked (unless overridden by slot) |

## Usage Example

```vue
<BasePricingTable
  title="Pricing"
  description="Choose the plan that fits your needs."
  :plans="[
    {
      name: 'Starter',
      description: 'Basic features',
      features: ['Feature A', 'Feature B'],
      priceMonthly: 10,
      priceYearly: 100,
      ctaLabel: 'Get Started',
      ctaLink: '/signup'
    },
    {
      name: 'Pro',
      description: 'Advanced features',
      features: ['Feature A', 'Feature B', 'Feature C'],
      priceMonthly: 30,
      priceYearly: 300,
      ctaLabel: 'Upgrade',
      ctaLink: '/upgrade',
      isPopular: true
    }
  ]"
  v-model:period="period"
  :disabled="false"
  @cta="onPlanCta"
/>