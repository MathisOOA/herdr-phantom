// Demo view so `herdr-app check` can render the kit. Not placed in any layout.
import { View } from "gpui-kit";
import { v_flex } from "gpui-base";
import { theme } from "herdr";
import { cutout, slantChip, meter, card, label } from "./ui.js";

export default class PhantomKitDemo extends View {
  render() {
    const t = theme();
    return v_flex().size_full().bg(t.chrome).p(16).gap(12)
      .child(cutout(t, "THE HIDEOUT", 28))
      .child(slantChip(t, { id: "demo-chip", label: "Overview", active: true }))
      .child(meter(t, 0.3))
      .child(card(t, [label(t, "Spend, 30d")]));
  }
}
