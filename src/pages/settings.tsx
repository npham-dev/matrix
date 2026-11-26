import {
  Heading,
  Text,
  Surface,
  View,
  Input,
  Switch,
  Icon,
  Separator,
  Button,
  AlertDialog,
} from "@koide-labs/ui";
import type { IconName } from "@koide-labs/ui/components/icon";
import { useNavigate } from "react-router";
import { useSnapshot } from "valtio";

import { AppShell } from "../components/app-shell";
import { cn } from "../lib/cn";
import { createDefaultLocalStorage, store } from "../lib/store";

export function Settings() {
  const snap = useSnapshot(store);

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
          value={snap.localStorage.apiKey}
          onValueChange={(value) => {
            store.localStorage.apiKey = value;
          }}
          label="API Key"
        />
      </Section>
      <Section title="Review Behavior" description="Confirmation prompts and progress saving.">
        <SwitchInput
          label="Confirm flashcard reviews"
          checked={snap.localStorage.confirmReviews}
          onCheckedChange={(checked) => {
            store.localStorage.confirmReviews = checked;
          }}
        />
        <SwitchInput
          label="Sync progress to Mochi"
          description={`Only "review" mode tracks progress.`}
          checked={snap.localStorage.syncProgress}
          onCheckedChange={(checked) => {
            store.localStorage.syncProgress = checked;
          }}
        />
      </Section>
      <Section
        title="Motion & Interaction"
        description="Manage head gestures and quick-tap keybinds."
      >
        <SwitchInput
          label="Enable nodding"
          description="Nod to swipe. Gestures can drain battery life faster."

          checked={snap.localStorage.enableNodding}
          onCheckedChange={(checked) => {
            store.localStorage.enableNodding = checked;
          }}
        />

        <Separator />

        <VisualKeybind icons={["arrow-up-line"]} description="Forgot flashcard" />
        <VisualKeybind icons={["arrow-down-line"]} description="Remembered flashcard" />
        <VisualKeybind icons={["circle-line"]} description="Next side / Confirm" />
        <VisualKeybind icons={["circle-line", "circle-line"]} description="Exit" />
      </Section>
      <Section title="Delete data" description="Reset everything">
        <DeleteDataButton />
      </Section>
    </AppShell>
  );
}

function DeleteDataButton() {
  const navigate = useNavigate();

  return (
    <AlertDialog
      title="Reset all app data?"
      description="This will permanently delete all your custom decks, flashcards, and settings. This action cannot be undone."
      trigger={
        <Button leftIcon="delete-bin-line" interactive="negative_fill">
          Delete Data
        </Button>
      }
      actions={[
        {
          children: "Cancel",
        },
        {
          children: "Delete Data",
          onClick: () => {
            store.localStorage = createDefaultLocalStorage();
            navigate("/onboarding");
          },
        },
      ]}
    ></AlertDialog>
  );
}

// TODO enable changing keybinds

const iconToAction: Record<string, string> = {
  "arrow-up-line": "Swipe up",
  "arrow-down-line": "Swipe down",
  "circle-line": "Tap",
  "circle-line,circle-line": "Double Tap",
};

function VisualKeybind(props: { icons: IconName[]; description: string }) {
  const iconKey = props.icons.join(",");
  return (
    <View className="flex-row justify-between">
      <View className="flex-row items-center gap-2">
        <View className="flex-row gap-0.5">
          {props.icons.map((name, i) => (
            <Icon name={name} key={i} />
          ))}
        </View>
        {iconKey in iconToAction ? <Text> {iconToAction[iconKey]} </Text> : null}
      </View>
      <Text>{props.description}</Text>
    </View>
  );
}

function SwitchInput({
  label,
  description,
  ...props
}: Switch.Props & { label: string; description?: string }) {
  return (
    <View render={<label />} className="flex-row items-center justify-between gap-2">
      <View className="flex-1 overflow-hidden">
        <Text>{label}</Text>
        <Text color="dimmer" size="sm">
          {description}
        </Text>
      </View>
      <Switch {...props} />
    </View>
  );
}

function Section(
  props: React.PropsWithChildren<{ title: string; description: string; className?: string }>,
) {
  return (
    <View render={<section />} className="gap-1">
      <View>
        <Heading size="xl">{props.title}</Heading>
        <Text multiline>{props.description}</Text>
      </View>
      <Surface elevated className={cn("gap-2 rounded-default p-2", props.className)}>
        {props.children}
      </Surface>
    </View>
  );
}
