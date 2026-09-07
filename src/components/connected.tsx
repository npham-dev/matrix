import { View, Text, Button } from "@koide-labs/ui";
import { useSnapshot } from "valtio";

import { cn } from "../lib/cn";
import { useEvenApp } from "./even-app-provider";
import { state } from "./state";

export function Connected() {
  const { isLoaded } = useSnapshot(state);
  const app = useEvenApp();

  return (
    <View className="flex-row items-center justify-between border-t border-t-outline-dimmest pt-2">
      {isLoaded ? (
        <Status color="positive" text="Connected to Even G2" />
      ) : (
        <>
          <Status color="negative" text="Disconnected from Even G2" />
          <Button
            size="sm"
            leftIcon="refresh-line"
            onClick={() => {
              app.init();
            }}
          >
            Reload
          </Button>
        </>
      )}
    </View>
  );
}

function Status(props: { color: "positive" | "negative"; text: string }) {
  return (
    <View className="h-7 flex-row items-center gap-1.5">
      <View
        className={cn(
          "h-2 w-2 rounded-full",
          props.color === "positive" ? "bg-positive-default" : "bg-negative-default",
        )}
      ></View>
      <Text size="sm" color="dimmer">
        {props.text}
      </Text>
    </View>
  );
}
