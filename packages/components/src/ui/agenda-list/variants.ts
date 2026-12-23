import { cva } from "class-variance-authority";
import {
  zuiAgendaListBase,
  zuiAgendaListEvent,
  zuiAgendaListCurrent,
} from "../../design-system/agenda-list";
export const agendaListVariants = cva(zuiAgendaListBase);
export const agendaEventVariants = cva(zuiAgendaListEvent, {
  variants: { current: { true: zuiAgendaListCurrent } },
});
