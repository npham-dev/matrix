import { IconButton, View } from "@koide-labs/ui";
import { Link, useLocation, useNavigate } from "react-router";

export function AppShell(
  props: React.PropsWithChildren<{
    actions?: React.ReactNode;
    className?: string;
  }>,
) {
  const navigate = useNavigate();
  const location = useLocation();
  const isSettings = location.pathname === "/settings";

  return (
    <View className="gap-2">
      <View render={<header />} className="flex-row justify-between">
        {isSettings ? (
          <>
            <IconButton
              alt="Back Home"
              icon="arrow-left-line"
              onClick={() => {
                navigate(-1);
              }}
            />
            <View className="flex-row items-center gap-2">{props.actions}</View>
          </>
        ) : (
          <>
            <View className="flex-row items-center gap-2">{props.actions}</View>
            <IconButton
              alt="Settings"
              icon="settings-2-line"
              render={<Link to="/settings" />}
              nativeButton={false}
            />
          </>
        )}
      </View>
      <View className={props.className}>{props.children}</View>
    </View>
  );
}
