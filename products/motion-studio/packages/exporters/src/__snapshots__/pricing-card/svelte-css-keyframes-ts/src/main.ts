import { mount } from "svelte";
import PricingCard from "./PricingCard.svelte";
import "./index.css";

mount(PricingCard, { target: document.getElementById("app")! });
