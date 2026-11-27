import { Text, Heading, View, Input, Button } from "@koide-labs/ui";
import { useNavigate } from "react-router";

import { evenApp, withEvenApp } from "../lib/even-app";
import { store } from "../lib/store";

export function Onboarding() {
  const navigate = useNavigate();

  return (
    <>
      <View className="gap-2">
        <View className="gap-0.5">
          <Heading size="2xl">Welcome to Matrix.</Heading>
          <Text multiline color="dimmer">
            Matrix lets you review flashcards directly with your Even Realities G2 glasses. To
            continue, we need your Mochi API key.
          </Text>
        </View>

        <View
          className="flex-row gap-2"
          render={
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const apiKey = new FormData(event.target).get("api_key")?.toString().trim() || "";
                if (apiKey.length === 0) {
                  return;
                }
                store.localStorage.apiKey = apiKey;
                navigate("/");
              }}
            />
          }
        >
          <Input
            id="api_key"
            name="api_key"
            placeholder="API Key"
            required
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            defaultValue={store.localStorage.apiKey}
          />
          <Button interactive="primary_fill" rightIcon="arrow-right-line" type="submit">
            Continue
          </Button>
        </View>
      </View>
    </>
  );
}

export const loader = withEvenApp(() => {
  evenApp.navigateTo("/onboarding");
});
