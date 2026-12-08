"use client";

import { Search } from "lucide-react";
import handleRelativeTime, {
	ContactTabs,
	getInitials,
	handleTime,
	handleHoursTime,
} from "@/lib/utils";
import { useContactStore } from "@/stores/contact/contact_store";
import { useGetContacts } from "@/hooks/contact/get_contacts";
import { useDeleteContact } from "@/hooks/contact/delete_contact";
import { useBulkDeleteContacts } from "@/hooks/contact/bulk_delete";
import { useUserProfile } from "@/hooks/user/profile";
import { CustomButton } from "@/components/custom/common/customButton";
import { CustomDrawer } from "@/components/custom/common/drawer";
import CustomPagination from "../custom/common/customPagination";
import AddContactForm from "./forms/add_contact";
import Detail from "./forms/detail";
import { useEffect, useState } from "react";
import { useSelection } from "@/hooks/use-selection";
import { SelectCheckbox } from "../custom/common/selectCheckbox";
import { BulkActionBar } from "../custom/common/bulkActionBar";

const ContactRowSkeleton = () => (
	<div className="flex items-center justify-between p-4 border-b last:border-b-0 animate-pulse">
		<div className="flex items-center gap-4 flex-1">
			<div className="h-10 w-10 rounded-full bg-gray-200" />
			<div className="flex flex-col gap-2">
				<div className="h-3.5 md:w-36 w-20 bg-gray-200 rounded-full" />
				<div className="h-3  md:w-24 w-15 bg-gray-200 rounded-full" />
			</div>
		</div>
		<div className="flex-1">
			<div className="h-3.5 md:w-28 w-14 bg-gray-200 rounded-full" />
		</div>
		<div className="flex-1">
			<div className="h-3.5 md:w-24 w-14 bg-gray-200 rounded-full" />
		</div>
		<div className="h-7 md:w-16 w-10  bg-gray-200 rounded-full" />
	</div>
);

export default function Body() {
	const categoryObjects = Object.values(ContactTabs);
	const categories = [...categoryObjects];
	const { setSelectedContact } = useContactStore();
	const [activeTab, setActiveTab] = useState(categories[0]);
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(25);
	const [search, setSearch] = useState("");
	const { data: me } = useUserProfile();
	// The backend only lets admins and sales managers bulk delete
	const canBulkDelete = me?.role === "admin" || me?.role === "sales_manager";
	const bulkDelete = useBulkDeleteContacts();

	const {
		data: contacts,
		isPending,
		isError,
	} = useGetContacts({
		temperature:
			activeTab === ContactTabs.ALL ? undefined : activeTab.toLowerCase(),
		page,
		limit,
		search,
	});
	const { mutate: deleteContact, isPending: isLoading } = useDeleteContact();
	const isFiltering = search.trim() !== "" || activeTab !== ContactTabs.ALL;
	// Contacts ticked for bulk delete (this page only; cleared when the list changes)
	const { selected, toggle, toggleAll, clear } = useSelection();
	const clearSelection = clear;
	const pageIds = contacts?.data.map((c) => c._id) ?? [];
	const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;

	// Selection only covers the visible page
	useEffect(clear, [clear, page, limit, search, activeTab]);

	return (
		<div className="w-full flex-col flex gap-8">
			<div className="flex max-md:flex-col max-md:gap-3 max-md:items-start items-center justify-between w-full">
				<div className="border border-[#D9E1E8] xl:w-lg md:w-sm w-full rounded-full text-[#3A2418] bg-[#F2F7FB] flex flex-row items-center gap-2 py-3 px-3">
					<Search color="#3A2418" size={20} />
					<input
						type="text"
						onChange={(e) => {
							setSearch(e.target.value);
							clearSelection();
						}}
						placeholder="Search by name,email,company..."
						className="flex-1  placeholder:text-sm h-full outline-0 focus-visible:ring-0"
					/>
				</div>
				<div className="flex flex-row items-center gap-2 py-2">
					{categories.map((tab, index) => (
						<button
							key={index}
							className={` ${
								tab === ContactTabs.ALL
									? "rounded-full px-5"
									: "rounded-full px-4"
							} flex flex-row items-center cursor-pointer xl:text-base text-sm font-normal capitalize gap-2 py-2 ${
								tab.toLowerCase() === activeTab.toLowerCase()
									? "bg-[#0091FE] text-white"
									: "bg-[#F2F7FB] text-[#334155] border border-[#D9E1E8] hover:bg-gray-200 transition-colors"
							}`}
							onClick={() => {
								setActiveTab(tab);
								clearSelection();
							}}
						>
							{tab.toLowerCase()}
						</button>
					))}
				</div>
			</div>

			<div className="w-full">
				{/* Loading state */}
				{isPending && (
					<div className="border border-[#D9E1E8] rounded-t-[12px]">
						{Array.from({ length: 6 }).map((_, i) => (
							<ContactRowSkeleton key={i} />
						))}
					</div>
				)}

				{/* Error state */}
				{!isPending && !isFiltering && contacts?.data.length === 0 && (
					<div className="flex flex-col items-center gap-4 py-20 border border-[#D9E1E8] rounded-[12px]">
						<span className="text-base font-normal text-foreground">
							No companies yet
						</span>
						<CustomDrawer
							label="Add Company"
							trigger={
								<CustomButton
									variant="default"
									className="rounded-full flex flex-row items-center gap-2 px-5 py-2.5"
								>
									<span>Add your first contact</span>
								</CustomButton>
							}
						>
							{(close) => <AddContactForm onSuccess={close} />}
						</CustomDrawer>
					</div>
				)}

				{/* Contacts list */}
				{!isPending &&
					!isError &&
					contacts &&
					contacts.data.length > 0 && (
						<div className="w-full">
							<div className="border border-[#D9E1E8] rounded-t-[12px]">
								{canBulkDelete && (
								<div className="flex items-center gap-3 px-5 max-md:px-1.5 py-2.5 border-b border-b-[#D9E1E8] bg-[#F2F7FB] rounded-t-[12px]">
									<SelectCheckbox
										label="Select all contacts on this page"
										checked={
											pageIds.length > 0 &&
											selectedOnPage === pageIds.length
										}
										indeterminate={
											selectedOnPage > 0 &&
											selectedOnPage < pageIds.length
										}
										onChange={() => toggleAll(pageIds)}
									/>
									<span className="text-xs text-foreground">
										{selectedOnPage > 0
											? `${selectedOnPage} selected`
											: "Select all"}
									</span>
								</div>
								)}
								{contacts.data.map((contact, index) => (
									<CustomDrawer
										key={index}
										label="Contact Details"
										trigger={
											<div
												className={`flex items-center gap-3 max-md:gap-1.5 w-full py-3 max-md:py-2 px-5 max-md:px-1.5 border-b border-b-[#D9E1E8] last:border-b-0 cursor-pointer ${
													selected.has(contact._id)
														? "bg-[#0091FE]/5"
														: "bg-white"
												}`}
												onClick={() =>
													setSelectedContact(contact)
												}
											>
												{canBulkDelete && (
													<SelectCheckbox
														label={`Select ${contact.first_name} ${contact.last_name}`}
														checked={selected.has(contact._id)}
														onChange={() =>
															toggle(contact._id)
														}
													/>
												)}
												<div className="grid grid-cols-5 lg:gap-4 gap-1 max-md:gap-0.5 flex-1 min-w-0 items-center">
													<div className="flex col-span-2 items-center gap-4 flex-1">
														<div className="bg-[#D8F3F1] h-10 w-10 max-md:h-8 px-2 max-md:w-8 rounded-full flex items-center justify-center md:text-base text-sm font-medium text-[#2F9E94]">
															{getInitials(
																[
																	contact.first_name,
																	contact.last_name,
																]
																	.filter(Boolean)
																	.join(" "),
															)}
														</div>
														<div className="flex flex-col items-start">
															<span className="md:text-sm text-xs text-start font-medium">
																{contact.first_name +
																	" " +
																	contact.last_name}
															</span>
															<span className="md:text-sm text-xs font-normal text-foreground">
																{contact.role_title}
															</span>
														</div>
												</div>

												<div className="flex flex-col items-start overflow-hidden">
													<span className="md:text-sm text-xs font-normal truncate text-foreground">
														{contact.company_id
															?.name ?? "------"}
													</span>
												</div>

												<div className="flex flex-col items-center flex-1">
													<span className="md:text-sm text-xs truncate font-normal text-foreground">
														{handleHoursTime(
															contact.created_at,
														)}
													</span>
												</div>

												<div className="flex flex-col items-end gap-2">
													<div
														className={`px-3 py-1 flex max-md:justify-center rounded-full md:text-sm text-xs self-auto font-medium ${
															contact.temperature.toLocaleLowerCase() ===
															ContactTabs.HOT.toLocaleLowerCase()
																? "bg-[#0091FE] text-white"
																: contact.temperature ===
																	  ContactTabs.WARM.toLocaleLowerCase()
																	? "bg-[#00B3A6] text-white"
																	: "bg-[#94A3B8] text-white"
														}`}
													>
														<span className="md:text-sm text-xs font-normal self-center ">
															{
																contact.temperature
															}
														</span>
													</div>
												</div>
												</div>
											</div>
										}
									>
										{(close) => (
											<Detail
												onDelete={() =>
													deleteContact(contact._id, {
														onSuccess: () =>
															close(),
													})
												}
												isLoading={isLoading}
											/>
										)}
									</CustomDrawer>
								))}
							</div>
							<div className="border border-t-0 border-[#F3D9C4] rounded-b-[12px] px-4 py-3">
								<CustomPagination
									page={page}
									totalPages={contacts.total_pages}
									limit={limit}
									onPageChange={(p) => {
										setPage(p);
										clearSelection();
									}}
									onLimitChange={(newLimit) => {
										setLimit(newLimit);
										setPage(1);
										clearSelection();
									}}
								/>
							</div>
						</div>
					)}

				{!isPending &&
					!isError &&
					isFiltering &&
					contacts?.data.length === 0 && (
						<div className="flex flex-col items-center gap-4 py-20 border border-[#E8E8E8] rounded-[12px]">
							<span className="text-base font-normal text-foreground">
								{activeTab === ContactTabs.ALL
									? "No contacts match your search"
									: `No ${activeTab.toLowerCase()} contacts found`}
							</span>
						</div>
					)}
			</div>

			<BulkActionBar
				count={selected.size}
				noun={["contact", "contacts"]}
				onClear={clear}
				isDeleting={bulkDelete.isPending || isLoading}
				onDelete={(close) => {
					if (bulkDelete.isPending || isLoading) return;
					const ids = Array.from(selected);
					const done = () => {
						clear();
						close();
					};
					// One contact goes through the regular delete; the bulk
					// endpoint is only for two or more
					if (ids.length === 1) {
						deleteContact(ids[0], {
							onSuccess: (res) => {
								if (res.status) done();
							},
						});
						return;
					}
					bulkDelete.mutate(ids, { onSuccess: done });
				}}
			/>
		</div>
	);
}
