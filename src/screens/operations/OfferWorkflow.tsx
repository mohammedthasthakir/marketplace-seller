import { useState } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { queryClient, useAccess } from "../../auth";
import { getOffers, offerRecord } from "../../api/sellerReads";
import { offerActions, offerCreate, offerStatus, sellerWrites, updateOffer } from "../../api/workspace";
import { Action, Field, Notice, useRequest } from "../Entry";
import { SellerLimit } from "../../config/SellerLimit";

type Offer = z.infer<typeof offerRecord>;
const fields = [
  ["productId", "Master product UUID"], ["sellerSku", "Seller SKU"], ["price", "Price"],
  ["compareAtPrice", "Compare-at price (optional)"], ["condition", "Condition: NEW, REFURBISHED or USED"],
  ["titleOverride", "Offer title (optional)"], ["descriptionOverride", "Description (optional)"],
  ["returnWindowDays", "Return window in days"], ["replacementWindowDays", "Replacement window in days"],
  ["warrantyMonths", "Warranty in months"], ["returnTerms", "Return terms (optional)"],
  ["replacementTerms", "Replacement terms (optional)"], ["warrantyTerms", "Warranty terms (optional)"],
] as const;

export function OfferWorkflow({ id }: { id?: string }) {
  const sellerId = useAccess((state) => state.sellerId);
  const params = useLocalSearchParams<{ productId?: string; page?: string; status?: string }>();
  const status = offerStatus.safeParse(params.status).data;
  const page = Number(params.page);
  const selectedPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const selected = useQuery({
    queryKey: ["seller", sellerId, "offers", selectedPage, status], enabled: Boolean(sellerId && id),
    queryFn: ({ signal }) => getOffers({ page: selectedPage, status }, signal),
  });
  if (!sellerId) return null;
  if (!id) return <OfferForm productId={params.productId} />;
  const offer = selected.data?.items.find((row) => row.id === id);
  return <>
    {selected.isFetching ? <Notice text="Loading the selected results page…" /> : null}
    {selected.error ? <><Notice text={selected.error.message} error /><Action label="Retry list page" onPress={() => void selected.refetch()} /></> : null}
    {selected.isSuccess && !offer ? <Notice text="This offer is no longer on the selected page. Find it in the offers list; the server has no offer-detail endpoint." /> : null}
    {offer && selected.isSuccess ? <OfferDetail key={`${sellerId}:${offer.id}`} offer={offer} /> : null}
  </>;
}

async function refreshOffers() {
  await queryClient.invalidateQueries({ queryKey: ["seller", useAccess.getState().sellerId, "offers"] });
}

function OfferDetail({ offer }: { offer: Offer }) {
  const request = useRequest();
  const [confirm, setConfirm] = useState<ReturnType<typeof offerActions>[number]>();
  return <>
    <Notice text={`${offer.titleOverride ?? offer.product.name} · ${offer.sellerSku} · ${offer.currency} ${offer.price} · ${offer.status.replaceAll("_", " ")}`} />
    {offer.afterSalesPolicy ? <Notice text={`Returns: ${offer.afterSalesPolicy.returnWindowDays} days · Replacements: ${offer.afterSalesPolicy.replacementWindowDays} days · Warranty: ${offer.afterSalesPolicy.warrantyMonths} months`} /> : null}
    {offerActions(offer.status).map((action) => <Action key={action} label={`Review ${action}`} secondary disabled={request.pending || request.cooldown > 0}
      onPress={() => setConfirm(action)} />)}
    {confirm ? <>
      <Notice text={confirm === "submit" ? "Submit for moderation? Submission does not mean approval." : `Confirm that you want to ${confirm} this offer.`} />
      <Action label={`Confirm ${confirm}`} disabled={request.pending || request.cooldown > 0 || !offerActions(offer.status).includes(confirm)}
        onPress={() => void request.run(async () => {
          setConfirm(undefined);
          try { await sellerWrites.offerAction(offer.id, confirm); } finally { await refreshOffers(); }
        })} />
      <Action label="Cancel" secondary onPress={() => setConfirm(undefined)} />
    </> : null}
    {request.error ? <Notice text={request.error} error /> : null}
    {offer.status === "DRAFT" || offer.status === "REJECTED" ? <OfferForm offer={offer} /> : null}
  </>;
}

function OfferForm({ productId, offer }: { productId?: string; offer?: Offer }) {
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const request = useRequest();
  const initial = offer ? { ...offer, ...offer.afterSalesPolicy } : { productId };
  const form = useForm({ defaultValues: Object.fromEntries(fields.map(([key]) =>
    [key, String((initial as Record<string, unknown>)[key] ?? "")])) as Record<typeof fields[number][0], string> });
  const parse = (input: typeof form.formState.defaultValues) => {
    const v = input ?? {};
    const number = (raw?: string) => raw?.trim() && /^\d+(?:\.\d+)?$/.test(raw.trim()) ? Number(raw) : raw?.trim() ? NaN : undefined;
    const body = { ...v, price: number(v.price), compareAtPrice: number(v.compareAtPrice),
      titleOverride: v.titleOverride?.trim() || undefined, descriptionOverride: v.descriptionOverride?.trim() || undefined,
      condition: v.condition?.trim() || undefined,
      afterSalesPolicy: { returnWindowDays: number(v.returnWindowDays), replacementWindowDays: number(v.replacementWindowDays),
        warrantyMonths: number(v.warrantyMonths), returnTerms: v.returnTerms?.trim() || undefined,
        replacementTerms: v.replacementTerms?.trim() || undefined, warrantyTerms: v.warrantyTerms?.trim() || undefined },
    };
    return offer ? updateOffer.safeParse(body) : offerCreate.safeParse(body);
  };
  return <>
    {!offer ? <SellerLimit limit="seller.catalogue.max_active_offers" label="Maximum active offers" /> : null}
    {!review ? <>
      {fields.filter(([key]) => !offer || (key !== "productId" && key !== "condition")).map(([key, label]) => <Field key={key} name={key} control={form.control} label={label} />)}
      <Action label={offer ? "Review offer changes" : "Review new offer"} onPress={form.handleSubmit((values) => {
        const result = parse(values);
        setError(result.success ? "" : result.error.issues.map((issue) => `Check ${issue.path.join(".")}.`).join(" "));
        setReview(result.success);
      })} />
    </> : <>
      <Notice text={`Save ${form.getValues("sellerSku")} at ${form.getValues("price")}? This does not publish your offer.`} />
      <Action label={request.pending ? "Saving…" : "Save offer"} disabled={request.pending || request.cooldown > 0} onPress={() => void request.run(async () => {
        const result = parse(form.getValues());
        if (!result.success) return;
        setReview(false);
        try {
          if (offer) await sellerWrites.updateOffer(offer.id, updateOffer.parse(result.data));
          else await sellerWrites.createOffer(offerCreate.parse(result.data));
        } finally { await refreshOffers(); }
        router.replace("/offers");
      })} />
      <Action label="Edit entries" secondary disabled={request.pending} onPress={() => setReview(false)} />
    </>}
    {error || request.error ? <Notice text={error || request.error} error /> : null}
  </>;
}
