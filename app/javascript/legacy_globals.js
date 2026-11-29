// Modules exposed as globals to the legacy libraries (see legacy.js),
// loaded before them (see ApplicationHelper#javascript_tags)

import { StateBadgeSet, StateSet } from 'components/state_badge_set';
import { geocodingInput } from 'components/geocodingInput';
import { ajax, customFetch } from 'services/ajax';
import RBush from 'rbush';
import moment from 'moment';
import { notify, setup } from 'services/notification';
import { enableDatePicker, enableDateRangePicker, enableDatetimePicker, enableTimePicker } from 'lib/flatpickr';
import { open, openFromElementDataAttributes, openRemote } from 'components/modal';
import { I18n } from 'services/i18n';
import * as Behave from 'services/behave';
import { delegateListener, onDomReady, onElementDetected } from 'lib/domEventUtils';
import autosize from 'autosize';
import { closeDialog, openDialog as openAjaxDialog, setDialogContent } from 'lib/dialog';
import { ajaxErrorHandler, setStorageUnitName, stopEvent, toggleValidateButton } from 'lib/forms';
import { openDialog } from 'components/dialog';
import _ from 'lodash';
import L from 'leaflet';
import * as echarts from 'echarts';
import 'lib/leaflet';
import { mapeditor, visualization } from 'lib/registries';
import { MasterProductionService } from 'services/masterProductionService';
import { VarietyService } from 'services/varietyService';
import { CultivableZoneService } from 'services/cultivableZoneService';
import { CampaignService } from 'services/campaignService';
import { ProductService } from 'services/productService';
import { GeocodingService } from 'services/GeocodingService';
import { Modal } from 'lib/ekylibre_modal';
import { Taskboard } from 'lib/taskboard';
import { echartFor } from 'lib/echarts';


export let Ekylibre = {
    ajax,
    ajaxErrorHandler,
    delegateListener,
    echartFor,
    dialog: { open: openAjaxDialog, close: closeDialog, setContent: setDialogContent },
    Dialog: { open: openDialog },
    fetch: customFetch,
    forms: {
        date: { enableDatePicker, enableDateRangePicker, enableDatetimePicker, enableTimePicker },
    },
    notification: { setup, notify },
    onElementDetected,
    onDomReady,
    MasterProductionService,
    VarietyService,
    CultivableZoneService,
    CampaignService,
    ProductService,
    GeocodingService,
    modal: Modal,
    setStorageUnitName,
    stopEvent,
    taskboard: Taskboard,
    toggleValidateButton,
};

export let globals = {
    Behave,
    calcul: {},
    DynamicModal: {
        open,
        openFromElementDataAttributes,
        openRemote,
    },
    mapeditor,
    StateBadgeSet,
    StateSet,
    geocodingInput,
    visualization,
};

export let vendors = {
    _,
    autosize,
    I18n,
    moment,
    RBush,
    L,
    echarts,
};

Object.assign(window, vendors, globals);
window.ekylibre = Ekylibre;
