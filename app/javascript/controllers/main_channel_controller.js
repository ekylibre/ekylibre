import { Controller } from '@hotwired/stimulus';
import { cable } from 'lib/cable';

// Main channel of the user (data-main-channel-account-value): ends the update
// jobs spinners and refreshes the notifications menu, with a browser
// notification for each unread one (former channels/main.js)
let notificationsSetUp = false;

function template(notification) {
    const $ = window.jQuery;
    return $('<a class="notifications-menu__item">').attr('href', notification.url).append(
        $('<div class="notification">').attr('data-id', notification.id).append(
            $('<div class="notification__state text-center">').append($('<i class="icon">').addClass(notification.icon)),
            $('<div class="notification__message">').html(notification.message),
            $('<div class="notification__time">').text(notification.time),
        ),
    );
}

export default class extends Controller {
    static values = { account: String };

    connect() {
        if (!notificationsSetUp) {
            notificationsSetUp = true;
            window.ekylibre.notification.setup({ icon: window.EkylibreAssets['icon/ipad.png'] }).catch(() => {});
        }
        const { consumer, subscriptions } = cable();
        if (subscriptions.MainChannel || subscriptions.MainChannelPending) return;
        subscriptions.MainChannelPending = true;
        consumer.subscriptions.create({ channel: 'MainChannel', roomId: this.accountValue }, {
            received: (data) => {
                if (data.event === 'update_job_over') {
                    window.jQuery('.update-job').attr('disabled', false);
                    window.jQuery('.bqspinner').hide();
                } else if (data.event === 'new_notification') {
                    this.updateNotifications();
                }
            },
            connected() {
                subscriptions.MainChannel = this;
            },
        });
    }

    updateNotifications() {
        const $ = window.jQuery;
        window.ekylibre.ajax.json({ url: '/backend/notifications/unread' }).then((data) => {
            const counter = $('.notifications-btn__counter');
            counter.removeClass('notifications-btn__counter--animated');
            $('.notifications-menu__placeholder').toggle(data.total_count <= 0);
            counter.toggleClass('notifications-btn__counter--with-notifications', data.total_count > 0);
            counter.text(data.total_count > 0 ? data.total_count : '');
            const displayed = $('.notification').map((_index, notification) => $(notification).data('id')).toArray();
            if (data.unread_notifs.some((notification) => !displayed.includes(notification.id))) {
                counter.addClass('notifications-btn__counter--animated');
                window.setTimeout(() => counter.removeClass('notifications-btn__counter--animated'), 2500);
            }
            $('.notifications-menu__item').remove();
            data.unread_notifs.forEach((notification) => window.ekylibre.notification.notify(notification));
            $('.notifications-menu__placeholder').after(data.unread_notifs.map(template).reverse());
        }).catch(() => console.log('unable to display latest notification'));
    }
}
