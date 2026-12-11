import { mount } from "svelte";
import ProductCard from "./ProductCard.svelte";
import "./index.css";

mount(ProductCard, { target: document.getElementById("app")! });
