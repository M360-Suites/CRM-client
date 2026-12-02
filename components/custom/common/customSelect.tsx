import { cn } from "@/lib/utils";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

export interface SelectProps {
	label?: string;
	error?: string;
	placeholder: string;
	selectable: {
		name: string;
		value: string;
	}[];
	value?: string;
	onChange?: (value: string) => void;
	className?: string;
	// "sm" is the compact version for dense panels (the automation builder)
	size?: "default" | "sm";
	// Extra classes for the trigger
	triggerClassName?: string;
}

export function CustomSelect({
	label,
	error,
	placeholder,
	selectable,
	value,
	onChange,
	className,
	size = "default",
	triggerClassName,
}: SelectProps) {
	const sm = size === "sm";
	return (
		<div
			className={cn("w-full min-w-0 flex flex-col gap-3 font-inter", className)}
		>
			{label && (
				<label className="text-foreground font-regular max-md:text-xs text-base/[120%]">
					{label}
				</label>
			)}
			{/* Controlled Select: value is a string, onChange receives the selected string */}
			<Select value={value} onValueChange={(v: string) => onChange?.(v)}>
				<SelectTrigger
					className={cn(
						`w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:truncate rounded-[10px] border flex flex-row justify-between items-center ${
							error ? "border-foundation-error-6" : "border-[#D9E1E8]"
						} bg-[#F2F7FB]`,
						sm ? "h-9 py-0 px-3 rounded-lg text-xs" : "px-4 py-7",
						triggerClassName,
					)}
				>
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
				<SelectContent
					position="popper"
					align="center"
					className="w-(--radix-select-trigger-width)"
				>
					<SelectGroup>
						<SelectLabel className={sm ? "text-[11px] py-1" : "max-md:text-sm"}>
							{placeholder}
						</SelectLabel>
						{selectable.length === 0 ? (
							<div
								className={`font-inter px-2 text-muted-foreground text-center ${sm ? "py-2 text-xs" : "py-3 text-sm"}`}
							>
								{`No ${label ?? "options"} available`}
							</div>
						) : (
							selectable.map((opt) => (
								<SelectItem
									key={opt.value}
									value={opt.value}
									className={sm ? "py-1.5 text-xs" : "py-3 max-md:text-sm"}
								>
									{opt.name}
								</SelectItem>
							))
						)}
					</SelectGroup>
				</SelectContent>
			</Select>
		</div>
	);
}
