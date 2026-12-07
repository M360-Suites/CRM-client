"use client";

import { LoaderCircle, LucideIcon } from "lucide-react";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";

const TONES = {
	default: {
		chip: "border-[#BFDBFE] bg-[#EFF6FF]",
		icon: "#0091FE",
		button: "bg-[#0091FE] hover:bg-[#0082E6]",
	},
	warning: {
		chip: "border-[#FDE68A] bg-[#FFFBEB]",
		icon: "#D97706",
		button: "bg-[#D97706] hover:bg-[#B45309]",
	},
	danger: {
		chip: "border-[#FECACA] bg-[#FEF2F2]",
		icon: "#DC2626",
		button: "bg-[#DC2626] hover:bg-[#B91C1C]",
	},
};

// "Are you sure?" before a destructive or important action. While `pending`
// (the request is running) both buttons are locked and it can't be closed.
export default function ConfirmModal({
	open,
	onOpenChange,
	icon: Icon,
	title,
	description,
	confirmLabel,
	tone = "default",
	pending = false,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	icon: LucideIcon;
	title: string;
	description: React.ReactNode;
	confirmLabel: string;
	tone?: keyof typeof TONES;
	pending?: boolean;
	onConfirm: () => void;
}) {
	const t = TONES[tone];
	return (
		<Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
			<DialogContent
				showCloseButton={false}
				className="sm:max-w-[400px] p-7 gap-0 flex flex-col items-start text-left rounded-2xl ring-0 shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
			>
				<div
					className={`h-10 w-10 rounded-full border flex items-center justify-center ${t.chip}`}
				>
					<Icon size={18} color={t.icon} />
				</div>
				<DialogTitle className="mt-5 text-lg font-medium text-[#0F172A]">
					{title}
				</DialogTitle>
				<DialogDescription className="mt-2 text-[13px] leading-5 text-[#64748B]">
					{description}
				</DialogDescription>
				<div className="mt-6 grid w-full grid-cols-2 gap-2">
					<DialogClose
						disabled={pending}
						className="h-10 rounded-lg border border-[#D9E1E8] text-[13px] text-[#334155] hover:bg-gray-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
					>
						Cancel
					</DialogClose>
					<button
						type="button"
						onClick={() => !pending && onConfirm()}
						disabled={pending}
						aria-busy={pending}
						className={`flex items-center justify-center gap-1.5 h-10 rounded-lg text-[13px] font-medium text-white cursor-pointer disabled:opacity-70 disabled:cursor-wait ${t.button}`}
					>
						{pending && <LoaderCircle size={14} className="animate-spin" />}
						{confirmLabel}
					</button>
				</div>
			</DialogContent>
		</Dialog>
	);
}
