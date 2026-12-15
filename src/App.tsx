import { Flex, Heading, Table, Text } from '@radix-ui/themes'
import { Badge, Button } from './components'

// Referencia visual: la matriz completa de variantes de cada componente.
// Es lo que Figma tendrá que reproducir en la Fase 2.
const colors = ['indigo', 'crimson', 'green', 'gray'] as const
const sizes = ['1', '2', '3'] as const
const buttonVariants = ['solid', 'soft', 'surface', 'outline', 'ghost'] as const
const badgeVariants = ['solid', 'soft', 'surface', 'outline'] as const

export default function App() {
  return (
    <Flex direction="column" gap="6" p="6">
      <Heading size="7">Design system · referencia visual</Heading>

      <section>
        <Heading size="5" mb="3">Button</Heading>
        <Table.Root variant="surface">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>variant / color</Table.ColumnHeaderCell>
              {sizes.map((s) => (
                <Table.ColumnHeaderCell key={s}>size {s}</Table.ColumnHeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {buttonVariants.flatMap((v) =>
              colors.map((c) => (
                <Table.Row key={`${v}-${c}`}>
                  <Table.RowHeaderCell><Text size="1">{v} · {c}</Text></Table.RowHeaderCell>
                  {sizes.map((s) => (
                    <Table.Cell key={s}>
                      <Button variant={v} color={c} size={s}>Button</Button>
                    </Table.Cell>
                  ))}
                </Table.Row>
              )),
            )}
          </Table.Body>
        </Table.Root>
      </section>

      <section>
        <Heading size="5" mb="3">Badge</Heading>
        <Table.Root variant="surface">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>variant / color</Table.ColumnHeaderCell>
              {sizes.map((s) => (
                <Table.ColumnHeaderCell key={s}>size {s}</Table.ColumnHeaderCell>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {badgeVariants.flatMap((v) =>
              colors.map((c) => (
                <Table.Row key={`${v}-${c}`}>
                  <Table.RowHeaderCell><Text size="1">{v} · {c}</Text></Table.RowHeaderCell>
                  {sizes.map((s) => (
                    <Table.Cell key={s}>
                      <Badge variant={v} color={c} size={s}>Badge</Badge>
                    </Table.Cell>
                  ))}
                </Table.Row>
              )),
            )}
          </Table.Body>
        </Table.Root>
      </section>
    </Flex>
  )
}
