import 'package:flutter/material.dart';
import 'package:get/get.dart';
import '../../../../../data/models/task/task_model.dart';
import '../../../../../data/models/task/task_status.dart';
import '../../../../../utils/constants/app_colors.dart';
import '../../../../../utils/constants/app_sizes.dart';
import '../../../../../utils/formatters/date_formatter.dart';
import '../../../../../utils/theme/app_theme.dart';
import '../../../controllers/today_tasks_controller.dart';
import 'bottom_sheets/blocked_reason_bottom_sheet.dart';
import 'bottom_sheets/status_bottom_sheet.dart';
import 'status_chip_widget.dart';

/// One task. Tap it to move it to another status.
class TaskCardWidget extends StatelessWidget {
  const TaskCardWidget({super.key, required this.task, required this.controller});

  final TaskModel task;
  final TodayTasksController controller;

  Future<void> _openStatusSheet(BuildContext context) async {
    final next = await StatusBottomSheet.show(context, task);
    if (next == null || !context.mounted) return;
    if (next == TaskStatus.blocked) {
      final reason = await BlockedReasonBottomSheet.show(context);
      if (reason == null) return;
      controller.changeStatus(task, next, blockedReason: reason);
    } else {
      controller.changeStatus(task, next);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDone = task.status == TaskStatus.done;
    final due = DateFormatter.shortDate(task.dueDate);
    final overdue = !isDone && DateFormatter.isOverdue(task.dueDate);

    return AnimatedOpacity(
      duration: const Duration(milliseconds: 250),
      opacity: isDone ? 0.65 : 1,
      child: Material(
        color: AppColors.card,
        borderRadius: BorderRadius.circular(AppSizes.radiusMd),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppSizes.radiusMd),
          onTap: () => _openStatusSheet(context),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppSizes.radiusMd),
              border: Border.all(color: AppColors.border),
            ),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // status stripe
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 250),
                    width: 5,
                    decoration: BoxDecoration(
                      color: task.status.color,
                      borderRadius: const BorderRadius.horizontal(left: Radius.circular(AppSizes.radiusMd)),
                    ),
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.all(AppSizes.md),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: Text(
                                  task.title,
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    decoration: isDone ? TextDecoration.lineThrough : null,
                                  ),
                                ),
                              ),
                              const SizedBox(width: AppSizes.sm),
                              _PriorityBars(priority: task.priority),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(task.teamName, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                          if (task.status == TaskStatus.blocked && task.blockedReason != null) ...[
                            const SizedBox(height: AppSizes.sm),
                            Text(
                              task.blockedReason!,
                              style: const TextStyle(color: AppColors.blockedInk, fontSize: 13),
                            ),
                          ],
                          const SizedBox(height: AppSizes.md),
                          Row(
                            children: [
                              Obx(() => StatusChipWidget(
                                    status: task.status,
                                    isSaving: controller.updatingIds.contains(task.id),
                                  )),
                              const Spacer(),
                              if (due != null)
                                Text(
                                  overdue ? 'overdue'.trParams({'date': due}) : 'due'.trParams({'date': due}),
                                  style: AppTheme.mono(
                                    12,
                                    color: overdue ? AppColors.blockedInk : AppColors.muted,
                                    weight: overdue ? FontWeight.w600 : FontWeight.w400,
                                  ),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Three small bars: one lit for low, two for medium, three for high.
class _PriorityBars extends StatelessWidget {
  const _PriorityBars({required this.priority});

  final String priority;

  @override
  Widget build(BuildContext context) {
    final level = switch (priority) { 'high' => 3, 'medium' => 2, _ => 1 };
    final color = level == 3 ? AppColors.blocked : AppColors.ink;
    return Semantics(
      label: '$priority priority',
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(3, (i) {
          return Container(
            margin: const EdgeInsets.only(left: 2),
            width: 4,
            height: 6.0 + i * 4,
            decoration: BoxDecoration(
              color: i < level ? color : AppColors.border,
              borderRadius: BorderRadius.circular(2),
            ),
          );
        }),
      ),
    );
  }
}
