import { Heading, Text, Surface, View, Input, Checkbox, Switch } from "@koide-labs/ui";

import { AppShell } from "../components/app-shell";
import { cn } from "../lib/cn";
import { state } from "../lib/state";

export function Settings() {
  return (
    <AppShell className="gap-4">
      <Heading size="2xl">Settings</Heading>
      <Section title="Mochi" description="Configure Mochi client">
        <Input
          id="api_key"
          name="api_key"
          placeholder="API Key"
          required
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          defaultValue={state.localStorage.apiKey}
          label="API Key"
        />
      </Section>
      <Section
        title="Review Behavior"
        description="Set confirmation prompts and toggle progress saving."
      >
        <Switch />
      </Section>
      <Section
        title="Motion & Interaction"
        description="Manage head gestures and quick-tap keybinds."
      ></Section>
    </AppShell>
  );
}

function Section(
  props: React.PropsWithChildren<{ title: string; description: string; className?: string }>,
) {
  return (
    <View render={<section />} className="gap-1">
      <View>
        <Heading size="xl">{props.title}</Heading>
        <Text color="dimmer">{props.description}</Text>
      </View>
      <Surface elevated className={cn("rounded-default p-2", props.className)}>
        {props.children}
      </Surface>
    </View>
  );
}
