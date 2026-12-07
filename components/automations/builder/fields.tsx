"use client";

import { CustomSelect } from "@/components/custom/common/customSelect";

// Form controls for the step setup panels, styled after the design.

// Builder toasts sit bottom right, clear of the blue header and its buttons
export const BUILDER_TOAST = { position: "bottom-right" } as const;

const control =
	"w-full h-10 rounded-lg border border-[#E8E8E8] bg-white px-3 text-xs text-[#4A4A4A] outline-none focus:border-[#0091FE]";

export function Field({
	label,
	children,
	className = "",
}: {
	label: string;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		// A div, not a <label>: a label re-clicks the dropdown button inside it,
		// which closes the menu as soon as it opens
		<div role="group" aria-label={label} className={`flex flex-col gap-1 ${className}`}>
			<span className="text-sm font-medium text-[#4A4A4A]">{label}</span>
			{children}
		</div>
	);
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
	return <input {...props} className={`${control} ${props.className ?? ""}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
	return (
		<textarea
			rows={4}
			{...props}
			className={`${control} h-auto py-2.5 resize-none ${props.className ?? ""}`}
		/>
	);
}

// The app's shared dropdown, sized to match the other panel controls
export function SelectInput({
	value,
	onChange,
	options,
	placeholder = "Select an option",
}: {
	value: string;
	onChange: (value: string) => void;
	options: { value: string; label: string }[] | string[];
	placeholder?: string;
}) {
	return (
		<CustomSelect
			value={value || undefined}
			onChange={onChange}
			placeholder={placeholder}
			selectable={options.map((o) =>
				typeof o === "string"
					? { value: o, name: o }
					: { value: o.value, name: o.label },
			)}
			size="sm"
		/>
	);
}

export function PanelTitle({
	icon,
	children,
}: {
	icon: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<h3 className="flex items-center gap-1 text-base font-semibold text-black">
			<span className="h-6 w-6 flex items-center justify-center">{icon}</span>
			{children}
		</h3>
	);
}

export function SaveButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="w-fit h-8.5 rounded-full bg-[#0091FE] px-6 text-sm font-semibold text-[#F7FAFC] hover:bg-[#0082E6] cursor-pointer"
		>
			Save
		</button>
	);
}
