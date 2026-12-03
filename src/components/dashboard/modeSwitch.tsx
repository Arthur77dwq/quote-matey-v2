import { Label } from '../ui/label';
import { Switch } from '../ui/switch';

export function ModeSwitch({
  label,
  enabled,
  setEnabled,
}: {
  label: string;
  enabled: boolean;
  setEnabled: (x: boolean) => void;
}) {
  return (
    <div className="flex items-center space-x-2">
      <Switch
        className="data-[state=checked]:bg-green-600
    data-[state=unchecked]:bg-neutral-300"
        id="switch"
        checked={enabled}
        onCheckedChange={setEnabled}
      />
      <Label htmlFor="switch">{label}</Label>
    </div>
  );
}
