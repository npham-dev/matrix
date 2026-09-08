export function withDefaults<Props extends object, const Defaults extends Partial<Props>>(
  Component: React.ComponentType<Props>,
  defaultProps: Defaults,
) {
  type ComponentProps = Omit<Props, keyof Defaults> & Partial<Defaults>;
  return function DefaultComponent(props: ComponentProps) {
    const mergedProps = { ...defaultProps, ...props } as unknown as Props;
    return <Component {...mergedProps} />;
  };
}
