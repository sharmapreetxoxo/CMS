import 'package:flutter/material.dart';
import 'package:get/get.dart';
import '../../../../../../utils/constants/app_colors.dart';
import '../../../../../../utils/constants/app_sizes.dart';
import '../../../../../../utils/formatters/date_formatter.dart';
import '../../../../../../utils/theme/app_theme.dart';
import '../../../../controllers/today_tasks_controller.dart';

/// Greeting, today's date and a ring that fills as tasks get done.
class TodayHeaderSection extends StatelessWidget {
  const TodayHeaderSection({super.key, required this.controller});

  final TodayTasksController controller;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    return Container(
      color: AppColors.spruce,
      padding: EdgeInsets.fromLTRB(
        AppSizes.lg,
        MediaQuery.of(context).padding.top + AppSizes.sm,
        AppSizes.sm,
        AppSizes.lg,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text('app_name'.tr, style: AppTheme.display(18, color: Colors.white)),
              const Spacer(),
              IconButton(
                tooltip: 'sign_out'.tr,
                onPressed: controller.signOut,
                icon: const Icon(Icons.logout_rounded, color: AppColors.spruceMuted),
              ),
            ],
          ),
          const SizedBox(height: AppSizes.md),
          Padding(
            padding: const EdgeInsets.only(right: AppSizes.md),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        DateFormatter.longDay(now).toUpperCase(),
                        style: AppTheme.mono(11, color: AppColors.spruceMuted).copyWith(letterSpacing: 0.9),
                      ),
                      const SizedBox(height: AppSizes.xs),
                      Text(
                        '${DateFormatter.greetingKey(now).tr}, ${controller.firstName}',
                        style: AppTheme.display(28, color: Colors.white),
                      ),
                      const SizedBox(height: AppSizes.sm),
                      Obx(() => Text(
                            'today_summary'.trParams({
                              'open': '${controller.openCount}',
                              'done': '${controller.doneCount}',
                            }),
                            style: const TextStyle(color: AppColors.spruceMuted),
                          )),
                    ],
                  ),
                ),
                Obx(() => _ProgressRing(done: controller.doneCount, total: controller.tasks.length)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProgressRing extends StatelessWidget {
  const _ProgressRing({required this.done, required this.total});

  final int done;
  final int total;

  @override
  Widget build(BuildContext context) {
    final value = total == 0 ? 0.0 : done / total;
    return SizedBox(
      width: 76,
      height: 76,
      child: TweenAnimationBuilder<double>(
        tween: Tween(end: value),
        duration: const Duration(milliseconds: 600),
        curve: Curves.easeOutCubic,
        builder: (context, v, _) => Stack(
          fit: StackFit.expand,
          children: [
            CircularProgressIndicator(
              value: v,
              strokeWidth: 7,
              strokeCap: StrokeCap.round,
              backgroundColor: AppColors.spruceActive,
              color: AppColors.sunrise,
            ),
            Center(
              child: Text(
                '${(v * 100).round()}%',
                style: AppTheme.mono(16, color: Colors.white),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
